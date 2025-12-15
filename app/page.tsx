"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, CalendarDays, Dumbbell, Utensils, Droplets, Moon, RotateCcw, Download } from "lucide-react";

/**
 * Simple, offline-first personal tracker for your 3-month plan.
 * - Works on phone (responsive)
 * - Saves data in localStorage
 * - Lets you set a start date and then shows: current week + today's plan
 * - Weekly checkboxes for 12 weeks
 * - Optional daily quick tracking (water / sleep / tea sugar)
 */

const LS_KEY = "ismail_master_plan_v1";

const DAY_ORDER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

const PLAN = {
  Pazartesi: {
    sport: "21:15 Koşu (30 dk) + Koşu sonrası: Göğüs & Core (15 dk)",
    food: [
      "Sabah: Yumurta + Muz (yolda) + şekersiz kahve",
      "Öğle: Tavuk/Et + Salata + az pilav/1 dilim tam buğday",
      "Ara: Elma veya 1 avuç badem",
      "Akşam: Yoğurt + 1–2 yumurta (karbonhidrat yok)",
    ],
  },
  Salı: {
    sport: "21:15 Tempolu yürüyüş (25 dk) + Göğüs (10 dk)",
    food: [
      "Sabah: Yoğurt + ceviz",
      "Öğle: Balık/Tavuk + salata",
      "Ara: Meyve",
      "Akşam: Omlet + salata",
    ],
  },
  "Çarşamba": {
    sport: "21:15 Koşu (30 dk) + Core (15 dk)",
    food: [
      "Sabah: Tam buğday tost",
      "Öğle: Et + sebze",
      "Ara: Kuruyemiş",
      "Akşam: Çorba + salata",
    ],
  },
  Perşembe: {
    sport: "14:30 Yüzme (40–45 dk)",
    food: [
      "Sabah: Yumurta + muz",
      "Öğle: Hafif öğün (protein + sebze)",
      "Akşam: Protein + sebze (karbonhidrat yok)",
    ],
  },
  Cuma: {
    sport: "08:30 Yüzme (40 dk)",
    food: [
      "Sabah: Hafif kahvaltı",
      "Öğle: Normal öğün (porsiyon kontrollü)",
      "Akşam: Sebze + protein",
    ],
  },
  Cumartesi: {
    sport: "Opsiyonel: Hafif koşu / yürüyüş (30 dk)",
    food: [
      "Gün boyu: Serbest ama kontrollü (şekerli içecek yok)",
      "Akşam: Hafif (protein + sebze)",
    ],
  },
  Pazar: {
    sport: "Dinlenme / Hafif yürüyüş",
    food: [
      "Serbest ama porsiyon kontrollü",
      "Akşam: Hafif (protein + sebze)",
    ],
  },
};

function isoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function getMonday(d: Date) {
  const date = new Date(d);
  const day = date.getDay(); // 0 Sun..6 Sat
  const diff = (day === 0 ? -6 : 1) - day; // move to Monday
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function dayNameTR(d: Date) {
  const map: Record<number, string> = {
    1: "Pazartesi",
    2: "Salı",
    3: "Çarşamba",
    4: "Perşembe",
    5: "Cuma",
    6: "Cumartesi",
    0: "Pazar",
  };
  return map[d.getDay()];
}


function defaultState() {
  const today = new Date();
  const start = getMonday(today); // default: this week Monday
  const startISO = isoDate(start);

  const tracker: Record<number, Record<string, boolean>> = {};
  for (let w = 1; w <= 12; w++) {
    tracker[w] = {};
    for (const day of DAY_ORDER) tracker[w][day] = false;
  }

  const daily: Record<string, {
  waterL: number;
  sleepH: number;
  teaCupsSugary: number;
  notes: string;
}> = {};
  daily[isoDate(today)] = { waterL: 2.5, sleepH: 7, teaCupsSugary: 0, notes: "" };

  return {
    startISO,
    tracker,
    daily,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    // basic fallback
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

function saveState(state: unknown) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function weekIndexFromStart(startISO: string, date: Date = new Date()) {
  const start = new Date(startISO + "T00:00:00");
  const mondayStart = getMonday(start);
  const mondayNow = getMonday(date);
  const diffMs = mondayNow.getTime() - mondayStart.getTime();
  const diffWeeks = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
  return clamp(diffWeeks + 1, 1, 12);
}

function weekRangeFromStart(startISO: string, week: number) {
  const start = new Date(startISO + "T00:00:00");
  const monday = getMonday(start);
  const w = clamp(week, 1, 12);
  const from = new Date(monday);
  from.setDate(monday.getDate() + (w - 1) * 7);
  const to = new Date(from);
  to.setDate(from.getDate() + 6);
  return { from, to };
}

export default function PersonalFitnessTrackerApp() {

  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const [state, setState] = useState(() => loadState());
  const [activeWeek, setActiveWeek] = useState(() => weekIndexFromStart(loadState().startISO));

  useEffect(() => {
    saveState(state);
  }, [state]);

  // PWA install prompt handling (Android/Chrome, some browsers)
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);

    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("appinstalled", onAppInstalled);

    // Heuristic: if running in standalone display mode
    const mq = window.matchMedia?.("(display-mode: standalone)");
    const updateStandalone = () => setIsInstalled(!!mq?.matches);
    updateStandalone();
    mq?.addEventListener?.("change", updateStandalone);

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onAppInstalled);
      mq?.removeEventListener?.("change", updateStandalone);
    };
  }, []);

  const triggerInstall = async () => {
    try {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice;
      // Result is browser-dependent; appinstalled event handles success.
      setInstallPrompt(null);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setActiveWeek(weekIndexFromStart(state.startISO));
  }, [state.startISO]);

  const today = useMemo(() => new Date(), []);
  const todayISO = isoDate(today);
  const todayName = dayNameTR(today);

  const currentWeek = weekIndexFromStart(state.startISO, today);
  const currentRange = weekRangeFromStart(state.startISO, activeWeek);

  const weeklyDoneCount = useMemo(() => {
    const week = state.tracker?.[activeWeek] || {};
    return DAY_ORDER.reduce((acc, d) => acc + (week[d] ? 1 : 0), 0);
  }, [state.tracker, activeWeek]);

  const weeklyProgress = Math.round((weeklyDoneCount / 7) * 100);

  const daily = state.daily?.[todayISO] || { waterL: 2.5, sleepH: 7, teaCupsSugary: 0, notes: "" };

  const setDaily = (patch: any) => {
    setState((s: any) => ({
      ...s,
      daily: {
        ...(s.daily || {}),
        [todayISO]: { ...daily, ...patch },
      },
    }));
  };

  const toggleDay = (week: number, day: string) => {
    setState((s: any) => ({
      ...s,
      tracker: {
        ...s.tracker,
        [week]: {
          ...s.tracker[week],
          [day]: !s.tracker[week][day],
        },
      },
    }));
  };

  const resetAll = () => {
    const fresh = defaultState();
    setState(fresh);
    setActiveWeek(weekIndexFromStart(fresh.startISO));
  };

  const dayPlan = PLAN[todayName as keyof typeof PLAN];

  return (
    <div className="min-h-screen w-full bg-background p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="rounded-2xl shadow-sm">
            <CardHeader className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-xl">İsmail – 3 Aylık Plan Takip</CardTitle>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant={currentWeek === activeWeek ? "default" : "secondary"}>
                      Hafta {currentWeek} (bugün)
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-4 w-4" /> {todayName} • {todayISO}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {installPrompt && !isInstalled && (
                    <Button onClick={triggerInstall} className="rounded-2xl">
                      <Download className="mr-2 h-4 w-4" /> Uygulamayı Yükle
                    </Button>
                  )}
                  <Button variant="outline" onClick={resetAll} className="rounded-2xl">
                    <RotateCcw className="mr-2 h-4 w-4" /> Sıfırla
                  </Button>
                </div>
              </div>
              <Separator />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Card className="rounded-2xl">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Aktif hafta</div>
                    <div className="mt-1 text-2xl font-semibold">Hafta {activeWeek}</div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      {currentRange.from.toLocaleDateString()} – {currentRange.to.toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Haftalık ilerleme</div>
                    <div className="mt-1 flex items-end justify-between">
                      <div className="text-2xl font-semibold">{weeklyDoneCount}/7</div>
                      <div className="text-sm text-muted-foreground">{weeklyProgress}%</div>
                    </div>
                    <div className="mt-2">
                      <Progress value={weeklyProgress} />
                    </div>
                  </CardContent>
                </Card>
                <Card className="rounded-2xl">
                  <CardContent className="p-4">
                    <div className="text-sm text-muted-foreground">Başlangıç (Pzt)</div>
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        type="date"
                        value={state.startISO}
                        onChange={(e) => setState((s: any) => ({ ...s, startISO: (e.target as HTMLInputElement).value }))}
                        className="rounded-2xl"
                      />
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      Bu tarihe göre haftalar otomatik hesaplanır.
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardHeader>
          </Card>
        </motion.div>

        <Tabs defaultValue="today" className="w-full">
          <TabsList className="grid w-full grid-cols-3 rounded-2xl">
            <TabsTrigger value="today" className="rounded-2xl">
              Bugün
            </TabsTrigger>
            <TabsTrigger value="week" className="rounded-2xl">
              Hafta
            </TabsTrigger>
            <TabsTrigger value="tracker" className="rounded-2xl">
              Takip
            </TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="mt-4 space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Dumbbell className="h-5 w-5" /> Bugünün Planı ({todayName})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-2xl border p-3">
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4" /> Spor
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">{dayPlan?.sport || "Plan yok"}</div>
                </div>

                <div className="rounded-2xl border p-3">
                  <div className="flex items-center gap-2 font-medium">
                    <Utensils className="h-4 w-4" /> Beslenme
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                    {(dayPlan?.food || []).map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Card className="rounded-2xl">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Droplets className="h-4 w-4" /> Su (L)
                      </div>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        value={daily.waterL}
                        onChange={(e) => setDaily({ waterL: parseFloat(e.target.value || "0") })}
                        className="mt-2 rounded-2xl"
                      />
                      <div className="mt-2 text-xs text-muted-foreground">Hedef: 2.5–3.0 L</div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Moon className="h-4 w-4" /> Uyku (saat)
                      </div>
                      <Input
                        type="number"
                        step="0.5"
                        min="0"
                        value={daily.sleepH}
                        onChange={(e) => setDaily({ sleepH: parseFloat(e.target.value || "0") })}
                        className="mt-2 rounded-2xl"
                      />
                      <div className="mt-2 text-xs text-muted-foreground">Hedef: 7+</div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-2xl">
                    <CardContent className="p-4">
                      <div className="text-sm font-medium">Şekerli çay (bardak)</div>
                      <Input
                        type="number"
                        step="1"
                        min="0"
                        value={daily.teaCupsSugary}
                        onChange={(e) => setDaily({ teaCupsSugary: parseInt(e.target.value || "0", 10) })}
                        className="mt-2 rounded-2xl"
                      />
                      <div className="mt-2 text-xs text-muted-foreground">Hedef: 1. ay azalt → 2. ay 0</div>
                    </CardContent>
                  </Card>
                </div>

                <div className="rounded-2xl border p-3">
                  <div className="text-sm font-medium">Notlar</div>
                  <textarea
                    value={daily.notes}
                    onChange={(e) => setDaily({ notes: e.target.value })}
                    className="mt-2 w-full rounded-2xl border bg-background p-3 text-sm outline-none"
                    rows={3}
                    placeholder="Bugün nasıl geçti? (enerji, açlık, ağrı vs.)"
                  />
                </div>

                <Button
                  className="w-full rounded-2xl"
                  onClick={() => toggleDay(currentWeek, todayName)}
                >
                  {state.tracker?.[currentWeek]?.[todayName] ? "Bugünü Geri Al" : "Bugünü Tamamlandı Olarak İşaretle"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="week" className="mt-4 space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Hafta Görünümü</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    className="rounded-2xl"
                    onClick={() => setActiveWeek((w) => clamp(w - 1, 1, 12))}
                  >
                    ← Önce
                  </Button>
                  <Button
                    variant="outline"
                    className="rounded-2xl"
                    onClick={() => setActiveWeek((w) => clamp(w + 1, 1, 12))}
                  >
                    Sonra →
                  </Button>
                  <Badge variant={activeWeek === currentWeek ? "default" : "secondary"}>
                    {activeWeek === currentWeek ? "Bu hafta" : "Diğer hafta"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {DAY_ORDER.map((d) => {
                    const done = state.tracker?.[activeWeek]?.[d];
                    const p = PLAN[d as keyof typeof PLAN];
                    return (
                      <Card key={d} className="rounded-2xl">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-semibold">{d}</div>
                              <div className="mt-1 text-sm text-muted-foreground">{p?.sport}</div>
                              <div className="mt-2 text-sm">
                                <span className="font-medium">Beslenme:</span>
                                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                                  {(p?.food || []).slice(0, 3).map((x, i) => (
                                    <li key={i}>{x}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                            <Button
                              className="shrink-0 rounded-2xl"
                              variant={done ? "default" : "outline"}
                              onClick={() => toggleDay(activeWeek, d)}
                            >
                              {done ? "✓" : "☐"}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tracker" className="mt-4 space-y-4">
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">12 Hafta Takip (Hızlı)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-muted-foreground">
                  Her haftanın günlük kutularını işaretle. Telefonunda offline çalışır.
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => {
                    const week = state.tracker?.[w];
                    const done = DAY_ORDER.reduce((acc, d) => acc + (week?.[d] ? 1 : 0), 0);
                    return (
                      <Card key={w} className="rounded-2xl">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="font-semibold">Hafta {w}</div>
                            <div className="text-sm text-muted-foreground">{done}/7</div>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {DAY_ORDER.map((d) => {
                              const checked = !!week?.[d];
                              return (
                                <Button
                                  key={d}
                                  size="sm"
                                  className="rounded-2xl"
                                  variant={checked ? "default" : "outline"}
                                  onClick={() => toggleDay(w, d)}
                                  title={`${d}`}
                                >
                                  {d.slice(0, 2)} {checked ? "✓" : "☐"}
                                </Button>
                              );
                            })}
                          </div>
                          <div className="mt-3">
                            <Progress value={Math.round((done / 7) * 100)} />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="rounded-2xl">
          <CardContent className="p-4 text-xs text-muted-foreground">
            İpucu: Bunu telefonunda “Ana ekrana ekle” yaparsan uygulama gibi kullanırsın (PWA).
            Veriler cihazında saklanır (localStorage).
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
