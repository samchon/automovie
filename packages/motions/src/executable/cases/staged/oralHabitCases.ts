import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IStagedCase } from "./IStagedCase";
import { gulpRows } from "./gulpRows";
import { pair } from "./pair";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { standingCase } from "./standingCase";

/**
 * A bite tucks the lower lip and lets it go, a purse pushes the lips out, a lick sweeps the
 * tongue from one side to the other, a clench tightens twice, a swallow dips the head and a puff
 * fills the cheeks. Every weight is chosen.
 */
export function oralHabitCases(): readonly IStagedCase[] {
  return [
    // The lips press on the left side alone.
    habit("lip-bite", [
      { jawOpen: 0, lipBiteLower: 0, mouthPressLeft: 0 }, { jawOpen: 0.2, lipBiteLower: 0, mouthPressLeft: 0 }, BITTEN, BITTEN,
      { jawOpen: 0.08, lipBiteLower: 0, mouthPressLeft: 0 }, { jawOpen: 0 },
    ], ["mouthPressRight"]),
    habit("lip-purse", [none(PURSED), PURSED, PURSED, none(PURSED)]),
    ...([["left-to-right", "Left", "Right"], ["right-to-left", "Right", "Left"]] as const).map(([name, first, second]): IStagedCase => {
      const out = { jawOpen: 0.12, tongueOut: 0.4 };
      const swept = (from: number, to: number) => ({ [`tongueTip${first}`]: from, [`tongueTip${second}`]: to, tongueLickSweep: from + to > 0 ? 0.4 : 0 });
      return habit(`lip-lick-${name}`, [
        { jawOpen: 0, tongueOut: 0, ...swept(0, 0) }, { ...out, ...swept(0, 0) }, { ...out, ...swept(0.6, 0) }, { ...out, ...swept(0, 0.6) },
        { jawOpen: 0.03, tongueOut: 0.1, ...swept(0, 0), ...pair({ mouthPress: 0 }) }, { jawOpen: 0, tongueOut: 0, ...pair({ mouthPress: 0.4 }) }, pair({ mouthPress: 0 }),
      ]);
    }),
    habit("jaw-clench", [0, 1, 0.55, 1, 0].map((share) => pair({ mouthPress: 0.65 * share, neckTension: 0.4 * share })), ["jawOpen"]),
    standingCase("oral-habit-gulp", 1.8, () => [playRows("habit", 0.3, gulpRows(STEP, 1))]),
    habit("cheek-puff", [
      { ...none(PUFFED), jawOpen: 0 }, { ...PUFFED, jawOpen: 0 }, { ...PUFFED, jawOpen: 0 },
      { cheekPuff: 0.15, mouthClose: 0, ...pair({ mouthPress: 0.15 }), jawOpen: 0.15 }, { cheekPuff: 0, ...pair({ mouthPress: 0 }), jawOpen: 0 },
    ]),
  ];
}

/** Stages of a habit in turn, and the channels that it leaves at rest. */
function habit(name: string, stages: readonly playRows.IShown[], spares: readonly string[] = []): IStagedCase {
  const [first, ...others] = stages.map((shown, index): playRows.IRow => [index === 0 ? 0 : STEP, shown]);
  return standingCase(`oral-habit-${name}`, 0.6 + STEP * others.length, () => [
    playRows("habit", 0.3, [first!, ...others]),
    ...spares.map((channel) => promised(`${channel} stays at rest`, here(), at("habit/key2"), { type: "coordinate", coordinate: { body: "a", of: channel } }, { most: 0 }, 0.01)),
  ]);
}

function none(shown: playRows.IShown): playRows.IShown {
  return Object.fromEntries(Object.keys(shown).map((key) => [key, 0]));
}

/** Seconds from a stage to the next. */
const STEP: number = 0.3;

const BITTEN = { jawOpen: 0.05, lipBiteLower: 0.8, mouthPressLeft: 0.3 };
const PURSED = { mouthPucker: 0.7, ...pair({ mouthPress: 0.4 }), mouthShrugLower: 0.25, chinDimple: 0.2 };
const PUFFED = { cheekPuff: 0.85, mouthClose: 0.3, ...pair({ mouthPress: 0.4 }) };
