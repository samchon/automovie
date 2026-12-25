import type { IAnimalAct } from "./IAnimalAct";

/** Pivot sites between both hind or both fore feet. */
const HIND: readonly [string, ...string[]] = ["leftHind", "rightHind"];
const FORE: readonly [string, ...string[]] = ["leftFore", "rightFore"];

/** Both feet of an end at one place, a little apart in height. */
function both(end: "Fore" | "Hind", place: IAnimalAct.IPlace): Readonly<Record<string, IAnimalAct.IPlace>> {
  return { [`left${end}`]: place, [`right${end}`]: { ...place, y: (place.y ?? 0) - 0.05 } };
}

/** Both feet of an end stand until a beat, and again from another one on. */
function between(end: "Fore" | "Hind", to: string, from: string, at: IAnimalAct.IPlace = {}): NonNullable<IAnimalAct["stands"]> {
  const list = [{ to }, { from, at }];
  return { [`left${end}`]: list, [`right${end}`]: list };
}

/** A foot alone. */
function one(foot: string, to: string, from: string, at: IAnimalAct.IPlace = {}): NonNullable<IAnimalAct["stands"]> {
  return { [foot]: [{ to }, { from, at }] };
}

const STAND: IAnimalAct.ITrunk = {};

/** Joint angles of folded fore and hind limbs, and straight limbs back at rest. */
const FORE_FOLDED: Readonly<Record<string, number>> = {
  "leftForeRadius.x": -55, "rightForeRadius.x": -55, "leftForeCannon.x": 120, "rightForeCannon.x": 120,
};
const FORE_HALF: Readonly<Record<string, number>> = {
  "leftForeRadius.x": -30, "rightForeRadius.x": -30, "leftForeCannon.x": 60, "rightForeCannon.x": 60,
};
const FORE_STRAIGHT: Readonly<Record<string, number>> = {
  "leftForeRadius.x": 0, "rightForeRadius.x": 0, "leftForeCannon.x": 0, "rightForeCannon.x": 0,
};
const HIND_FOLDED: Readonly<Record<string, number>> = {
  "leftHindTibia.x": 85, "rightHindTibia.x": 85, "leftHindCannon.x": -95, "rightHindCannon.x": -95,
};
const HIND_STRAIGHT: Readonly<Record<string, number>> = {
  "leftHindTibia.x": 0, "rightHindTibia.x": 0, "leftHindCannon.x": 0, "rightHindCannon.x": 0,
};
const LIMBS_SLACK: Readonly<Record<string, number>> = {
  "leftForeCannon.x": 35, "rightForeCannon.x": 25, "leftHindTibia.x": 35, "rightHindTibia.x": 25, "leftHindCannon.x": -30, "rightHindCannon.x": -20,
};

/** The hind legs carry the trunk, whose fore part is raised by some degrees. */
function raised(degrees: number, sinks: number, stays: number): IAnimalAct {
  return {
    over: HIND, stands: between("Fore", "gathers", "lands"),
    beats: [
      { name: "gathers", arrives: 0.45, trunk: { y: -sinks }, bends: { "neck.x": -10, "head.x": 5 } },
      { name: "rises", arrives: 0.6, trunk: { y: -sinks, pitch: degrees }, raised: both("Fore", { y: 0.75, z: 0.1 }), bends: { "neck.x": 5, "head.x": 10 } },
      { name: "holds", arrives: stays, trunk: { y: -sinks, pitch: degrees }, raised: both("Fore", { y: 0.75, z: 0.1 }) },
      { name: "lands", arrives: 0.6, trunk: STAND, bends: { "neck.x": 0, "head.x": 0 } },
    ],
  };
}

/** Both hind feet strike out behind, with the weight on the fore feet. */
function kicks(up: number, back: number, nose: number): IAnimalAct {
  return {
    over: FORE, stands: between("Hind", "gathers", "lands"),
    beats: [
      { name: "gathers", arrives: 0.35, trunk: { y: -0.06 }, bends: { "neck.x": 20 } },
      { name: "strikes", arrives: 0.3, trunk: { y: -0.03, pitch: -nose }, raised: both("Hind", { y: up, z: -back }), bends: { "neck.x": 40, "tail.x": 60 } },
      { name: "lands", arrives: 0.4, trunk: STAND, bends: { "neck.x": 0, "tail.x": 0 } },
    ],
  };
}

/** One foot goes up and back down, or strikes. */
function lifts(foot: string, place: IAnimalAct.IPlace, seconds: { readonly up: number; readonly stays: number; readonly down: number }, away: IAnimalAct.ITrunk, bends: IAnimalAct.IBeat["bends"] = {}): IAnimalAct {
  const calm = Object.fromEntries(Object.keys(bends).map((joint) => [joint, 0]));
  return {
    stands: one(foot, "shifts", "sets"),
    beats: [
      // The weight goes over the three others first.
      { name: "shifts", arrives: 0.4, trunk: away },
      { name: "lifts", arrives: seconds.up, trunk: away, raised: { [foot]: place }, ...(Object.keys(bends).length === 0 ? {} : { bends }) },
      { name: "holds", arrives: seconds.stays, trunk: away, raised: { [foot]: place } },
      { name: "sets", arrives: seconds.down, trunk: away, ...(Object.keys(bends).length === 0 ? {} : { bends: calm }) },
      { name: "settles", arrives: 0.4, trunk: STAND },
    ],
  };
}

/** A leap: all feet are in the air between `leaves` and `lands`, stated against the trunk. */
function leaps({ far, high, flies, strikes = {} }: { readonly far: number; readonly high: number; readonly flies: number; readonly strikes?: IAnimalAct.IBeat["tucked"] }): IAnimalAct {
  return {
    stands: {
      ...between("Fore", "gathers", "lands", { z: far }), ...between("Hind", "leaves", "settles", { z: far }),
    },
    beats: [
      { name: "gathers", arrives: 0.4, trunk: { y: -0.12, z: -0.05, pitch: 8 }, bends: { "neck.x": -5 } },
      { name: "leaves", arrives: 0.25, trunk: { y: 0.1, z: 0.25, pitch: 20 }, tucked: both("Fore", { y: 0.35, z: 0.1 }) },
      { name: "peaks", arrives: flies / 2, trunk: { y: high, z: far / 2 + 0.1, pitch: 0 }, tucked: { ...both("Fore", { y: 0.35, z: 0.1 }), ...both("Hind", { y: 0.3, z: -0.2 }), ...strikes }, bends: { "neck.x": 15 } },
      { name: "lands", arrives: flies / 2, trunk: { y: 0, z: far - 0.1, pitch: -14 }, tucked: both("Hind", { y: 0.35, z: -0.2 }) },
      { name: "settles", arrives: 0.3, trunk: { z: far }, bends: { "neck.x": 0 } },
    ],
  };
}

/** The trunk goes over the standing feet and back. */
function shifts(to: IAnimalAct.ITrunk, seconds: { readonly goes: number; readonly stays: number; readonly back: number }, bends: Readonly<Record<string, number>> = {}): IAnimalAct {
  const shown = Object.keys(bends).length > 0;
  return {
    beats: [
      { name: "goes", arrives: seconds.goes, trunk: to, ...(shown ? { bends } : {}) },
      { name: "holds", arrives: seconds.stays, trunk: to },
      { name: "returns", arrives: seconds.back, trunk: STAND, ...(shown ? { bends: Object.fromEntries(Object.keys(bends).map((joint) => [joint, 0])) } : {}) },
    ],
  };
}

/** Joints alone go to values and back, while the animal stands. */
function shows(bends: Readonly<Record<string, number>>, goes: number, stays: number): IAnimalAct {
  return shifts(STAND, { goes, stays, back: goes }, bends);
}

/** A joint goes to and fro. */
function swings(joints: Readonly<Record<string, number>>, times: number, half: number): IAnimalAct {
  const bends = (sign: number) => Object.fromEntries(Object.entries(joints).map(([joint, degrees]) => [joint, sign * degrees]));
  return {
    beats: [
      ...Array.from({ length: times }, (_, index) => [{ name: `there${index}`, arrives: half, bends: bends(1) }, { name: `back${index}`, arrives: half, bends: bends(-1) }]).flat(),
      { name: "rests", arrives: half, trunk: STAND, bends: bends(0) },
    ],
  };
}

/** It goes down on its chest and its haunches and gets up again. */
const LIES: IAnimalAct = {
  stands: {
    ...between("Fore", "kneels", "props", {}), ...between("Hind", "sinks", "pushes", {}),
  },
  rests: [
    { site: "leftCarpus", from: "sinks", to: "props", sets: "kneels" },
    { site: "rightCarpus", from: "sinks", to: "props", sets: "kneels" },
    { site: "sternum", from: "lies", to: "props", sets: "sinks" },
    { site: "haunches", from: "lies", to: "props", sets: "sinks" },
  ],
  beats: [
    { name: "kneels", arrives: 0.9, trunk: { y: null, pitch: -14 }, bends: { "neck.x": 15, ...FORE_HALF } },
    { name: "sinks", arrives: 0.8, trunk: { y: null, z: -0.05, pitch: -6 }, bends: FORE_FOLDED },
    { name: "lies", arrives: 0.8, trunk: { y: null, z: -0.1, pitch: 0 }, bends: { "neck.x": 5, ...FORE_FOLDED, ...HIND_FOLDED } },
    { name: "rests", arrives: 1.5, trunk: { y: null, z: -0.1, pitch: 0 }, bends: { ...FORE_FOLDED, ...HIND_FOLDED } },
    // The fore feet go out first, and the hind legs push the croup up.
    { name: "props", arrives: 0.7, trunk: { y: null, pitch: 14 }, bends: { ...FORE_STRAIGHT, ...HIND_FOLDED } },
    { name: "pushes", arrives: 0.5, trunk: { y: null, pitch: 4 }, bends: HIND_STRAIGHT },
    { name: "stands", arrives: 0.6, trunk: STAND, bends: { "neck.x": 0 } },
  ],
};

/** The hind legs fold until the haunches rest, and the fore legs stay. */
const SITS: IAnimalAct = {
  over: FORE,
  stands: { leftHind: [{ to: "folds" }, { from: "sits", at: { z: 0.2 }, sets: "folds" }], rightHind: [{ to: "folds" }, { from: "sits", at: { z: 0.2 }, sets: "folds" }] },
  rests: [{ site: "haunches", from: "sits", sets: "folds" }],
  beats: [
    { name: "folds", arrives: 0.4, trunk: { y: null, pitch: 12 } },
    { name: "sits", arrives: 0.6, trunk: { y: null, pitch: 45 }, bends: { "neck.x": -20, "tail.x": 20 } },
    { name: "stays", arrives: 1.5, trunk: { y: null, pitch: 45 } },
  ],
};

/** It sinks to one side and lies there. */
const FALLS: IAnimalAct = {
  stands: { leftFore: [{ to: "tips" }], rightFore: [{ to: "slips" }], leftHind: [{ to: "tips" }], rightHind: [{ to: "slips" }] },
  rests: [{ site: "leftFlank", from: "falls", sets: "tips" }],
  beats: [
    { name: "slips", arrives: 0.25, trunk: { y: null, x: 0.1, roll: -15 } },
    { name: "tips", arrives: 0.3, trunk: { y: null, x: 0.35, roll: -50 }, bends: LIMBS_SLACK },
    { name: "falls", arrives: 0.3, trunk: { y: null, x: 0.55, roll: -85 }, bends: { "neck.x": 15, ...LIMBS_SLACK } },
    { name: "lies", arrives: 0.8, trunk: { y: null, x: 0.55, roll: -85 } },
  ],
};

/** Fore quarters down, as before a play or a rider: one fore leg goes ahead and the other one kneels. */
const BOWS: IAnimalAct = {
  over: HIND,
  stands: { leftFore: [{ to: "gathers" }, { from: "bows", to: "holds", at: { z: 0.25 } }, { from: "rises", at: {} }], rightFore: [{ to: "gathers" }, { from: "rises", at: {} }] },
  beats: [
    { name: "gathers", arrives: 0.4, trunk: { y: -0.03, z: -0.05 } },
    { name: "bows", arrives: 0.8, trunk: { y: -0.1, z: -0.1, pitch: -28 }, raised: { rightFore: { y: 0.05, z: -0.35 } }, bends: { "neck.x": 35 } },
    { name: "holds", arrives: 0.8, trunk: { y: -0.1, z: -0.1, pitch: -28 }, raised: { rightFore: { y: 0.05, z: -0.35 } } },
    { name: "rises", arrives: 0.8, trunk: STAND, bends: { "neck.x": 0 } },
  ],
};

/** It turns about its hind feet, alternating diagonal pairs and closing square at the final heading. */
function spins(degrees: number, steps: number, seconds: number): IAnimalAct {
  const pairs: readonly (readonly [string, 0 | 1])[] = [["leftFore", 0], ["rightHind", 0], ["rightFore", 1], ["leftHind", 1]];
  const name = (step: number): string => (step === 0 ? "begin" : `step${step}`);
  const landings = (side: 0 | 1): readonly number[] => {
    const own: number[] = Array.from({ length: steps }, (_, index) => index + 1).filter((step) => step % 2 === side);
    return [...(side === 0 ? [0] : []), ...own, ...(steps % 2 === side ? [] : [steps + 1])];
  };
  return {
    over: HIND,
    // Each beat shifts one diagonal pair round the pivot while the other pair bears, then closes square.
    stands: Object.fromEntries(pairs.map(([foot, side]) => [foot, landings(side).map((step, index, all) => ({
      from: name(step),
      turn: (degrees * Math.min(step, steps)) / steps,
      ...(step === 0 ? {} : { sets: name(step - 1) }),
      to: all[index + 1] === undefined ? null : name(all[index + 1]! - 1),
    }))])),
    beats: Array.from({ length: steps + 1 }, (_, index) => ({
      name: name(index + 1),
      arrives: seconds,
      trunk: { yaw: (degrees * Math.min(index + 1, steps)) / steps, y: -0.04 },
    })),
  };
}

const QUICK = { up: 0.25, stays: 0.1, down: 0.25 } as const;
const SLOW = { up: 0.5, stays: 1.2, down: 0.5 } as const;

/**
 * Acts of animals on four legs over feet that stand, are raised or leap.
 *
 * Lengths are shares of the height of the trunk, so a row serves every animal with such feet. All
 * places, degrees and seconds are chosen, and the angles of the levade and of the pesade are those
 * of the riding school.
 */
export const ANIMAL_ACTS = {
  rear: raised(50, 0.08, 0.5),
  levade: raised(33, 0.22, 1.2),
  pesade: raised(45, 0.12, 1),
  buck: kicks(0.75, 0.5, 25),
  kick: kicks(0.5, 0.75, 14),
  leap: leaps({ far: 1.6, high: 0.45, flies: 0.55 }),
  hop: leaps({ far: 0.6, high: 0.15, flies: 0.3 }),
  courbette: leaps({ far: 0.5, high: 0.2, flies: 0.4 }),
  // The hind feet strike out at the highest point.
  capriole: leaps({ far: 0.3, high: 0.55, flies: 0.7, strikes: both("Hind", { y: 0.45, z: -0.6 }) }),
  startle: leaps({ far: -0.4, high: 0.08, flies: 0.25 }),
  bow: BOWS,
  sit: SITS,
  lie: LIES,
  fall: FALLS,
  spin: spins(90, 4, 0.35),
  baulk: shifts({ z: -0.15, y: -0.08, pitch: 5 }, { goes: 0.25, stays: 0.8, back: 0.7 }, { "neck.x": -20, "head.x": 10 }),
  "set-back": shifts({ z: -0.25, y: -0.12, pitch: 8 }, { goes: 0.5, stays: 1, back: 0.8 }, { "neck.x": 15 }),
  "camp-out": shifts({ z: 0.15, y: -0.06 }, { goes: 0.8, stays: 1, back: 0.8 }, { "neck.x": -10 }),
  lean: shifts({ x: 0.1, roll: -4 }, { goes: 0.6, stays: 1, back: 0.6 }),
  "lift-fore": lifts("leftFore", { y: 0.35, z: -0.15 }, SLOW, { x: -0.06, z: -0.05 }),
  "lift-hind": lifts("leftHind", { y: 0.3, z: -0.1 }, SLOW, { x: -0.06, z: 0.05 }),
  "cow-kick": lifts("leftHind", { x: 0.3, y: 0.3, z: 0.3 }, QUICK, { x: -0.08, z: 0.04 }),
  strike: lifts("rightFore", { y: 0.45, z: 0.4 }, QUICK, { x: 0.07, z: -0.06 }),
  stamp: lifts("rightHind", { y: 0.2 }, { up: 0.2, stays: 0.05, down: 0.12 }, { x: 0.06 }),
  paw: lifts("leftFore", { y: 0.12, z: 0.3 }, QUICK, { x: -0.07, z: -0.04 }),
  // One hind foot rests on its toe, and the hip of that side is lower.
  rest: lifts("rightHind", { y: 0.03, z: 0.08 }, SLOW, { x: 0.05, y: -0.02, roll: 3 }),
  graze: shows({ "neck.x": 75, "head.x": -10 }, 1.2, 1.5),
  "look-up": shows({ "neck.x": -30 }, 0.5, 1),
  "look-aside": shows({ "neck.y": 50 }, 0.6, 1),
  "ears-back": shows({ "leftEar.x": -60, "rightEar.x": -60, "neck.x": 10 }, 0.25, 1),
  "ears-ahead": shows({ "leftEar.x": 25, "rightEar.x": 25 }, 0.25, 1),
  flehmen: shows({ "neck.x": -35, "head.x": -20, "lip.x": -70 }, 0.8, 1.5),
  yawn: shows({ "neck.x": -15, "jaw.x": 20 }, 0.8, 0.8),
  "tail-up": shows({ "tail.x": 60, "tailMiddle.x": 20 }, 0.4, 1),
  threaten: shows({ "neck.x": 30, "leftEar.x": -70, "rightEar.x": -70, "jaw.x": 10 }, 0.35, 0.8),
  chew: swings({ "jaw.x": 8 }, 5, 0.3),
  shake: swings({ "neck.twist": 25, "tail.y": -20 }, 6, 0.08),
  swish: swings({ "tail.y": 35, "tailMiddle.y": 20 }, 3, 0.35),
  wag: swings({ "tail.y": 40, "tailMiddle.y": 25 }, 6, 0.12),
} as const satisfies Readonly<Record<string, IAnimalAct>>;
