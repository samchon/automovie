import type { IAnimalAct } from "./IAnimalAct";

/** Pivot sites between both hind or both fore feet. */
const HIND: readonly [string, ...string[]] = ["leftHind", "rightHind"];
const FORE: readonly [string, ...string[]] = ["leftFore", "rightFore"];

/** Both feet of an end at one place, a little apart in height. */
function both(
  end: "Fore" | "Hind",
  left: number,
  right: number,
  z: number,
): Readonly<Record<string, IAnimalAct.IPlace>> {
  return { [`left${end}`]: { y: left, z }, [`right${end}`]: { y: right, z } };
}

/** Both feet of an end stand until a beat, and again from another one on. */
function between(
  end: "Fore" | "Hind",
  to: string,
  from: string,
  at: IAnimalAct.IPlace = {},
): NonNullable<IAnimalAct["stands"]> {
  const list = [{ from: "begin", to }, { from, to: null, at }];
  return { [`left${end}`]: list, [`right${end}`]: list };
}

/** Feet that a row does not name stand where they were from the begin to the end. */
const STAY: readonly IAnimalAct.IStand[] = [{ from: "begin", to: null }];

/** A foot alone. */
function one(
  foot: string,
  to: string,
  from: string,
  at: IAnimalAct.IPlace = {},
): NonNullable<IAnimalAct["stands"]> {
  return { [foot]: [{ from: "begin", to }, { from, to: null, at }] };
}

const STAND: IAnimalAct.ITrunk = {};

/** The same bend of a joint on both sides, or that of each. */
function bent(
  joint: string,
  left: number,
  right: number = left,
): Readonly<Record<string, number>> {
  return { [`left${joint}`]: left, [`right${joint}`]: right };
}

/**
 * Joint angles of folded fore and hind limbs, and straight limbs back at rest.
 *
 * A stifle folds as far as that of a standing horse still can. In a horse the hock bends with it.
 */
const FORE_FOLDED: Readonly<Record<string, number>> = {
  ...bent("ForeRadius", -55),
  ...bent("ForeCannon", 120),
};
const FORE_HALF: Readonly<Record<string, number>> = {
  ...bent("ForeRadius", -30),
  ...bent("ForeCannon", 60),
};
const FORE_STRAIGHT: Readonly<Record<string, number>> = {
  ...bent("ForeRadius", 0),
  ...bent("ForeCannon", 0),
};
const HIND_FOLDED: Readonly<Record<string, number>> = {
  ...bent("HindTibia", 65),
  ...bent("HindCannon", -75),
};
const HIND_STRAIGHT: Readonly<Record<string, number>> = {
  ...bent("HindTibia", 0),
  ...bent("HindCannon", 0),
};
const LIMBS_SLACK: Readonly<Record<string, number>> = {
  ...bent("ForeCannon", 35, 25),
  ...bent("HindTibia", 35, 25),
  ...bent("HindCannon", -30, -20),
};

/** The hind legs carry the trunk, whose fore part is raised by some degrees. */
function raised(degrees: number, y: number, stays: number): IAnimalAct {
  const fore: Readonly<Record<string, IAnimalAct.IPlace>> = both(
    "Fore",
    0.75,
    0.7,
    0.1,
  );
  return {
    over: HIND,
    stands: between("Fore", "gathers", "lands"),
    others: STAY,
    beats: [
      {
        name: "gathers",
        arrives: 0.45,
        trunk: { y },
        bends: { neck: -10, head: 5 },
      },
      {
        name: "rises",
        arrives: 0.6,
        trunk: { y, pitch: degrees },
        raised: fore,
        bends: { neck: 5, head: 10 },
      },
      {
        name: "holds",
        arrives: stays,
        trunk: { y, pitch: degrees },
        raised: fore,
      },
      {
        name: "lands",
        arrives: 0.6,
        trunk: STAND,
        bends: { neck: 0, head: 0 },
      },
    ],
  };
}

/** Both hind feet strike out behind, with the weight on the fore feet. */
function kicks(
  left: number,
  right: number,
  z: number,
  pitch: number,
): IAnimalAct {
  return {
    over: FORE,
    stands: between("Hind", "gathers", "lands"),
    others: STAY,
    beats: [
      {
        name: "gathers",
        arrives: 0.35,
        trunk: { y: -0.06 },
        bends: { neck: 20 },
      },
      {
        name: "strikes",
        arrives: 0.3,
        trunk: { y: -0.03, pitch },
        raised: both("Hind", left, right, z),
        bends: { neck: 40, tail: 55 },
      },
      {
        name: "lands",
        arrives: 0.4,
        trunk: STAND,
        bends: { neck: 0, tail: 0 },
      },
    ],
  };
}

/** One foot goes up and back down, or strikes. */
function lifts(
  foot: string,
  place: IAnimalAct.IPlace,
  seconds: { readonly up: number; readonly stays: number; readonly down: number },
  away: IAnimalAct.ITrunk,
  bends: IAnimalAct.IBeat["bends"] = {},
): IAnimalAct {
  const calm = Object.fromEntries(
    Object.keys(bends).map((joint) => [joint, 0]),
  );
  return {
    stands: one(foot, "shifts", "sets"),
    others: STAY,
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

/** Positions of the trunk along a leap, and time between its three airborne keys. */
interface ILeap {
  readonly peak: IAnimalAct.IPlace;
  readonly lands: number;
  readonly far: number;
  readonly half: number;
  readonly strikes?: IAnimalAct.IBeat["tucked"];
}

/** All feet are in the air between `leaves` and `lands`, stated against the trunk. */
function leaps({ peak, lands, far, half, strikes = {} }: ILeap): IAnimalAct {
  const fore: Readonly<Record<string, IAnimalAct.IPlace>> = both(
    "Fore",
    0.35,
    0.3,
    0.1,
  );
  return {
    stands: {
      ...between("Fore", "gathers", "lands", { z: far }),
      ...between("Hind", "leaves", "settles", { z: far }),
    },
    others: [],
    beats: [
      {
        name: "gathers",
        arrives: 0.4,
        trunk: { y: -0.12, z: -0.05, pitch: 8 },
        bends: { neck: -5 },
      },
      {
        name: "leaves",
        arrives: 0.25,
        trunk: { y: 0.1, z: 0.25, pitch: 20 },
        tucked: fore,
      },
      {
        name: "peaks",
        arrives: half,
        trunk: { ...peak, pitch: 0 },
        tucked: { ...fore, ...both("Hind", 0.3, 0.25, -0.2), ...strikes },
        bends: { neck: 15 },
      },
      {
        name: "lands",
        arrives: half,
        trunk: { y: 0, z: lands, pitch: -14 },
        tucked: both("Hind", 0.35, 0.3, -0.2),
      },
      {
        name: "settles",
        arrives: 0.3,
        trunk: { z: far },
        bends: { neck: 0 },
      },
    ],
  };
}

/** The trunk goes over the standing feet and back. */
function shifts(
  to: IAnimalAct.ITrunk,
  seconds: { readonly goes: number; readonly stays: number; readonly back: number },
  bends: Readonly<Record<string, number>> = {},
): IAnimalAct {
  const shown = Object.keys(bends).length > 0;
  return {
    others: STAY,
    beats: [
      {
        name: "goes",
        arrives: seconds.goes,
        trunk: to,
        ...(shown ? { bends } : {}),
      },
      { name: "holds", arrives: seconds.stays, trunk: to },
      {
        name: "returns",
        arrives: seconds.back,
        trunk: STAND,
        ...(shown ? { bends: Object.fromEntries(Object.keys(bends).map((
          joint,
        ) => [joint, 0])) } : {}),
      },
    ],
  };
}

/** Joints alone go to values and back, while the animal stands. */
function shows(
  bends: Readonly<Record<string, number>>,
  goes: number,
  stays: number,
): IAnimalAct {
  return shifts(STAND, { goes, stays, back: goes }, bends);
}

/** Joints swing to both sides for some seconds, while the animal stands. */
function swings(
  joints: Readonly<Record<string, number>>,
  seconds: number,
  period: number,
  ramp: number,
): IAnimalAct {
  return {
    others: STAY,
    swings: { joints, period, ramp },
    beats: [{ name: "rests", arrives: seconds, trunk: STAND }],
  };
}

/** It goes down on its chest and its haunches and gets up again. */
const LIES: IAnimalAct = {
  openTrunk: true,
  stands: {
    ...between("Fore", "kneels", "props", {}), ...between("Hind", "sinks", "pushes", {}),
  },
  others: [],
  rests: [
    { site: "leftCarpus", on: null, from: "sinks", to: "props", sets: "kneels" },
    { site: "rightCarpus", on: null, from: "sinks", to: "props", sets: "kneels" },
    { site: "sternum", on: null, from: "lies", to: "props", sets: "sinks" },
    { site: "haunches", on: null, from: "lies", to: "props", sets: "sinks" },
  ],
  beats: [
    { name: "kneels", arrives: 0.9, trunk: { y: null, pitch: -14 }, bends: { neck: 15, ...FORE_HALF } },
    { name: "sinks", arrives: 0.8, trunk: { y: null, z: -0.05, pitch: -6 }, bends: FORE_FOLDED },
    { name: "lies", arrives: 0.8, trunk: { y: null, z: -0.1, pitch: 0 }, bends: { neck: 5, ...FORE_FOLDED, ...HIND_FOLDED } },
    { name: "rests", arrives: 1.5, trunk: { y: null, z: -0.1, pitch: 0 }, bends: { ...FORE_FOLDED, ...HIND_FOLDED } },
    // The fore feet go out first, and the hind legs push the croup up.
    { name: "props", arrives: 0.7, trunk: { y: null, pitch: 14 }, bends: { ...FORE_STRAIGHT, ...HIND_FOLDED } },
    { name: "pushes", arrives: 0.5, trunk: { y: null, pitch: 4 }, bends: HIND_STRAIGHT },
    { name: "stands", arrives: 0.6, trunk: STAND, bends: { neck: 0 } },
  ],
};

/** The hind legs fold until the haunches rest, and the fore legs stay. */
const SITS: IAnimalAct = {
  openTrunk: true,
  over: FORE,
  stands: {
    leftHind: [
      { from: "begin", to: "folds" },
      { from: "sits", to: null, at: { z: 0.2 }, sets: "folds" },
    ],
    rightHind: [
      { from: "begin", to: "folds" },
      { from: "sits", to: null, at: { z: 0.2 }, sets: "folds" },
    ],
  },
  others: STAY,
  rests: [{ site: "haunches", on: null, from: "sits", to: null, sets: "folds" }],
  beats: [
    { name: "folds", arrives: 0.4, trunk: { y: null, pitch: 12 } },
    {
      name: "sits",
      arrives: 0.6,
      trunk: { y: null, pitch: 45 },
      bends: { neck: -20, tail: 20 },
    },
    { name: "stays", arrives: 1.5, trunk: { y: null, pitch: 45 } },
  ],
};

/** It sinks to one side and lies there. */
const FALLS: IAnimalAct = {
  openTrunk: true,
  stands: {
    leftFore: [{ from: "begin", to: "tips" }],
    rightFore: [{ from: "begin", to: "slips" }],
    leftHind: [{ from: "begin", to: "tips" }],
    rightHind: [{ from: "begin", to: "slips" }],
  },
  others: [],
  rests: [{ site: "leftFlank", on: null, from: "falls", to: null, sets: "tips" }],
  beats: [
    { name: "slips", arrives: 0.25, trunk: { y: null, x: 0.1, roll: -15 } },
    {
      name: "tips",
      arrives: 0.3,
      trunk: { y: null, x: 0.35, roll: -50 },
      bends: LIMBS_SLACK,
    },
    {
      name: "falls",
      arrives: 0.3,
      trunk: { y: null, x: 0.55, roll: -85 },
      bends: { neck: 15, ...LIMBS_SLACK },
    },
    { name: "lies", arrives: 0.8, trunk: { y: null, x: 0.55, roll: -85 } },
  ],
};

/** Fore quarters down, as before a play or a rider: one fore leg goes ahead and the other one kneels. */
const BOWS: IAnimalAct = {
  over: HIND,
  stands: {
    leftFore: [
      { from: "begin", to: "gathers" },
      { from: "bows", to: "holds", at: { z: 0.25 } },
      { from: "rises", to: null },
    ],
    rightFore: [{ from: "begin", to: "gathers" }, { from: "rises", to: null }],
  },
  others: STAY,
  beats: [
    { name: "gathers", arrives: 0.4, trunk: { y: -0.03, z: -0.05 } },
    {
      name: "bows",
      arrives: 0.8,
      trunk: { y: -0.1, z: -0.1, pitch: -28 },
      raised: { rightFore: { y: 0.05, z: -0.35 } },
      bends: { neck: 35 },
    },
    {
      name: "holds",
      arrives: 0.8,
      trunk: { y: -0.1, z: -0.1, pitch: -28 },
      raised: { rightFore: { y: 0.05, z: -0.35 } },
    },
    { name: "rises", arrives: 0.8, trunk: STAND, bends: { neck: 0 } },
  ],
};

/**
 * The moving trunk needs a third bearing point off the supporting diagonal.
 * Each pair steps one foot at a time. The new support is down before the
 * old one lifts, later in the first step and earlier in the last as the
 * trunk accelerates and brakes. Only the five full beats turn the trunk.
 */
const SPIN: IAnimalAct = {
  over: HIND,
  stands: {
    leftFore: [
      { from: "begin", to: "step1" },
      { from: "lands2", turn: 45, sets: "step1", to: "step3" },
      { from: "lands4", turn: 90, sets: "step3", to: null },
    ],
    rightHind: [
      { from: "begin", to: "lifts2" },
      { from: "step2", turn: 45, sets: "lifts2", to: "lifts4" },
      { from: "step4", turn: 90, sets: "lifts4", to: null },
    ],
    rightFore: [
      { from: "begin", to: "lifts1" },
      { from: "step1", turn: 22.5, sets: "lifts1", to: "lifts3" },
      { from: "step3", turn: 67.5, sets: "lifts3", to: "lifts5" },
      { from: "step5", turn: 90, sets: "lifts5", to: null },
    ],
    leftHind: [
      { from: "lands1", turn: 22.5, sets: "begin", to: "step2" },
      { from: "lands3", turn: 67.5, sets: "step2", to: "step4" },
      { from: "lands5", turn: 90, sets: "step4", to: null },
    ],
  },
  others: [],
  beats: [
    { name: "lands1", arrives: 0.175 },
    { name: "lifts1", arrives: 0.0875 },
    { name: "step1", arrives: 0.0875, trunk: { yaw: 11.25, y: -0.04 } },
    { name: "lands2", arrives: 0.14 },
    { name: "lifts2", arrives: 0.07 },
    { name: "step2", arrives: 0.14, trunk: { yaw: 33.75, y: -0.04 } },
    { name: "lands3", arrives: 0.14 },
    { name: "lifts3", arrives: 0.07 },
    { name: "step3", arrives: 0.14, trunk: { yaw: 56.25, y: -0.04 } },
    { name: "lands4", arrives: 0.14 },
    { name: "lifts4", arrives: 0.07 },
    { name: "step4", arrives: 0.14, trunk: { yaw: 78.75, y: -0.04 } },
    { name: "lands5", arrives: 0.0875 },
    { name: "lifts5", arrives: 0.0875 },
    { name: "step5", arrives: 0.175, trunk: { yaw: 90, y: -0.04 } },
  ],
};

const QUICK = { up: 0.25, stays: 0.1, down: 0.25 } as const;
const SLOW = { up: 0.5, stays: 1.2, down: 0.5 } as const;

/**
 * Acts of animals on four legs over feet that stand, are raised or leap.
 *
 * Lengths are shares of the height of the trunk, so a row serves every animal with such feet. All
 * places, degrees and seconds are chosen, and the angles of the levade and of the pesade are those
 * of the riding school.
 *
 * Each bend names a single hinge. Flexion uses the bone name, with separate abduction and twist controls.
 */
export const ANIMAL_ACTS = {
  rear: raised(50, -0.08, 0.5),
  levade: raised(33, -0.22, 1.2),
  pesade: raised(45, -0.12, 1),
  buck: kicks(0.75, 0.7, -0.5, -25),
  kick: kicks(0.5, 0.45, -0.75, -14),
  leap: leaps({ peak: { y: 0.45, z: 0.9 }, lands: 1.5, far: 1.6, half: 0.275 }),
  hop: leaps({ peak: { y: 0.15, z: 0.4 }, lands: 0.5, far: 0.6, half: 0.15 }),
  courbette: leaps({ peak: { y: 0.2, z: 0.35 }, lands: 0.4, far: 0.5, half: 0.2 }),
  // The hind feet strike out at the highest point.
  capriole: leaps({ peak: { y: 0.55, z: 0.25 }, lands: 0.2, far: 0.3, half: 0.35, strikes: both("Hind", 0.45, 0.4, -0.6) }),
  startle: leaps({ peak: { y: 0.08, z: -0.1 }, lands: -0.5, far: -0.4, half: 0.125 }),
  bow: BOWS,
  sit: SITS,
  lie: LIES,
  fall: FALLS,
  spin: SPIN,
  baulk: shifts({ z: -0.15, y: -0.08, pitch: 5 }, { goes: 0.25, stays: 0.8, back: 0.7 }, { neck: -20, head: 10 }),
  "set-back": shifts({ z: -0.25, y: -0.12, pitch: 8 }, { goes: 0.5, stays: 1, back: 0.8 }, { neck: 15 }),
  "camp-out": shifts({ z: 0.15, y: -0.06 }, { goes: 0.8, stays: 1, back: 0.8 }, { neck: -10 }),
  lean: shifts({ x: 0.1, roll: -4 }, { goes: 0.6, stays: 1, back: 0.6 }),
  "lift-fore": lifts("leftFore", { y: 0.35, z: -0.15 }, SLOW, { x: -0.06, z: -0.05 }),
  "lift-hind": lifts("leftHind", { y: 0.3, z: -0.1 }, SLOW, { x: -0.06, z: 0.05 }),
  "cow-kick": lifts("leftHind", { x: 0.3, y: 0.3, z: 0.3 }, QUICK, { x: -0.08, z: 0.04 }),
  strike: lifts("rightFore", { y: 0.45, z: 0.4 }, QUICK, { x: 0.07, z: -0.06 }),
  stamp: lifts("rightHind", { y: 0.2 }, { up: 0.2, stays: 0.05, down: 0.12 }, { x: 0.06 }),
  paw: lifts("leftFore", { y: 0.12, z: 0.3 }, QUICK, { x: -0.07, z: -0.04 }),
  // One hind foot rests on its toe, and the hip of that side is lower.
  rest: lifts("rightHind", { y: 0.03, z: 0.08 }, SLOW, { x: 0.05, y: -0.02, roll: 3 }),
  graze: shows({ neck: 75, head: -10 }, 1.2, 1.5),
  "look-up": shows({ neck: -30 }, 0.5, 1),
  "look-aside": shows({ neckAbduction: 50 }, 0.6, 1),
  "ears-back": shows({ leftEar: -60, rightEar: -60, neck: 10 }, 0.25, 1),
  "ears-ahead": shows({ leftEar: 25, rightEar: 25 }, 0.25, 1),
  flehmen: shows({ neck: -35, head: -20, lip: -70 }, 0.8, 1.5),
  yawn: shows({ neck: -15, jaw: 20 }, 0.8, 0.8),
  "tail-up": shows({ tail: 55, tailMiddle: 25 }, 0.4, 1),
  threaten: shows({ neck: 30, leftEar: -70, rightEar: -70, jaw: 10 }, 0.35, 0.8),
  chew: swings({ jaw: 8 }, 3.3, 0.6, 0.3),
  shake: swings({ neckTwist: 25, tailAbduction: 20 }, 1.04, 0.16, 0.08),
  swish: swings({ tailAbduction: 35, tailMiddleAbduction: 20 }, 2.45, 0.7, 0.35),
  wag: swings({ tailAbduction: 40, tailMiddleAbduction: 25 }, 1.56, 0.24, 0.12),
} as const satisfies Readonly<Record<string, IAnimalAct>>;
