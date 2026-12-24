import { onPart } from "../../../internal/test/staging/onPart";
import type { IStagedCase } from "./IStagedCase";
import { beastCase } from "./beastCase";
import { bodySeen as seen } from "./bodySeen";
import { leggedAct } from "./leggedAct";
import { placeBeast } from "./placeBeast";

/**
 * Animals on four legs go through postures: they rear, buck, jump, bow, sit, lie, shake and paw.
 *
 * Each is a row of beats. The trunk is stated by its place and attitude, and a hoof by where it
 * stands or is raised to. Lengths are shares of the height of the trunk, so a row serves every
 * animal with such feet. All places, degrees and seconds are chosen, and the angles of the levade
 * and of the pesade are those of the riding school.
 */
export function beastActCases(): readonly IStagedCase[] {
  return Object.entries(ACTS).flatMap(([name, { kinds, ...what }]) => kinds.map((kind) => acts(`beast-${name}-${kind}`, kind, what)));
}

interface IRow extends Omit<leggedAct.IAct, "animal" | "size"> {
  /** Sites that are seen above or below the ground at a beat, in shares. */
  readonly sees?: readonly { readonly site: string; readonly at: string; readonly least?: number; readonly most?: number }[];
}

function acts(name: string, kind: placeBeast.Kind, { sees = [], ...what }: IRow): IStagedCase {
  return beastCase(name, {
    beasts: () => ({ actor: placeBeast(kind) }),
    does: ({ actor: { animal, size } }) => ({
      seconds: leggedAct.lasts(what.beats) + 0.4,
      statements: [
        ...leggedAct({ animal, size, ...what }),
        ...sees.map(({ site, at, least, most }) => seen.past(onPart(kind, site), onPart("ground", "top"), seen.UP, `acts/${at}`, {
          ...(least === undefined ? {} : { least: least * size }), ...(most === undefined ? {} : { most: most * size }),
        })),
      ],
    }),
  });
}

/** Share by which the hind and the fore feet are behind and ahead of the root. */
const HIND: number = -0.45;
const FORE: number = 0.45;

/** Both feet of an end at one place, a little apart in height. */
function both(end: "Fore" | "Hind", place: leggedAct.IPlace): Readonly<Record<string, leggedAct.IPlace>> {
  return { [`left${end}`]: place, [`right${end}`]: { ...place, y: (place.y ?? 0) - 0.05 } };
}

/** Both feet of an end stand until a beat, and again from another one on. */
function between(end: "Fore" | "Hind", to: string, from: string, at: leggedAct.IPlace = {}): NonNullable<leggedAct.IAct["stands"]> {
  const list = [{ to }, { from, at }];
  return { [`left${end}`]: list, [`right${end}`]: list };
}

/** A foot alone. */
function one(foot: string, to: string, from: string, at: leggedAct.IPlace = {}): NonNullable<leggedAct.IAct["stands"]> {
  return { [foot]: [{ to }, { from, at }] };
}

const STAND: leggedAct.ITrunk = {};

/** The hind legs carry the trunk, whose fore part is raised by some degrees. */
function raised(degrees: number, sinks: number, stays: number): IRow {
  return {
    over: HIND, stands: between("Fore", "gathers", "lands"),
    beats: [
      { name: "gathers", arrives: 0.45, trunk: { y: -sinks }, bends: { "neck.x": -10, "head.x": 5 } },
      { name: "rises", arrives: 0.6, trunk: { y: -sinks, pitch: degrees }, raised: both("Fore", { y: 0.75, z: 0.1 }), bends: { "neck.x": 5, "head.x": 10 } },
      { name: "holds", arrives: stays, trunk: { y: -sinks, pitch: degrees }, raised: both("Fore", { y: 0.75, z: 0.1 }) },
      { name: "lands", arrives: 0.6, trunk: STAND, bends: { "neck.x": 0, "head.x": 0 } },
    ],
    sees: [{ site: "leftFore", at: "holds", least: 0.4 }],
  };
}

/** Both hind feet strike out behind, with the weight on the fore feet. */
function kicks(up: number, back: number, nose: number): IRow {
  return {
    over: FORE, stands: between("Hind", "gathers", "lands"),
    beats: [
      { name: "gathers", arrives: 0.35, trunk: { y: -0.06 }, bends: { "neck.x": 20 } },
      { name: "strikes", arrives: 0.3, trunk: { y: -0.03, pitch: -nose }, raised: both("Hind", { y: up, z: -back }), bends: { "neck.x": 40, "tail.x": 60 } },
      { name: "lands", arrives: 0.4, trunk: STAND, bends: { "neck.x": 0, "tail.x": 0 } },
    ],
    sees: [{ site: "leftHind", at: "strikes", least: up - 0.15 }],
  };
}

/** One foot goes up and back down, or strikes. */
function lifts(foot: string, place: leggedAct.IPlace, seconds: { readonly up: number; readonly stays: number; readonly down: number }, away: leggedAct.ITrunk, bends: leggedAct.IBeat["bends"] = {}): IRow {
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
    sees: [{ site: foot, at: "holds", least: (place.y ?? 0) - 0.05 }],
  };
}

/** A leap: all feet are in the air between `leaves` and `lands`. */
function leaps({ far, high, flies, strikes = {} }: { readonly far: number; readonly high: number; readonly flies: number; readonly strikes?: leggedAct.IBeat["raised"] }): IRow {
  return {
    stands: {
      ...between("Fore", "gathers", "lands", { z: far }), ...between("Hind", "leaves", "settles", { z: far }),
    },
    beats: [
      { name: "gathers", arrives: 0.4, trunk: { y: -0.12, z: -0.05, pitch: 8 }, bends: { "neck.x": -5 } },
      { name: "leaves", arrives: 0.25, trunk: { y: 0.1, z: 0.25, pitch: 20 }, raised: both("Fore", { y: 0.5, z: 0.35 }) },
      { name: "peaks", arrives: flies / 2, trunk: { y: high, z: far / 2 + 0.1, pitch: 0 }, raised: { ...both("Fore", { y: high + 0.35, z: far / 2 + 0.2 }), ...both("Hind", { y: high + 0.3, z: far / 2 - 0.1 }), ...strikes }, bends: { "neck.x": 15 } },
      { name: "lands", arrives: flies / 2, trunk: { y: 0, z: far - 0.1, pitch: -14 }, raised: both("Hind", { y: high * 0.7 + 0.2, z: far - 0.3 }) },
      { name: "settles", arrives: 0.3, trunk: { z: far }, bends: { "neck.x": 0 } },
    ],
    sees: [{ site: "leftHind", at: "peaks", least: high * 0.8 }, { site: "leftFore", at: "peaks", least: high * 0.8 }],
  };
}

/** The trunk goes over the standing feet and back. */
function shifts(to: leggedAct.ITrunk, seconds: { readonly goes: number; readonly stays: number; readonly back: number }, bends: Readonly<Record<string, number>> = {}, over: number = 0): IRow {
  const shown = Object.keys(bends).length > 0;
  return {
    over,
    beats: [
      { name: "goes", arrives: seconds.goes, trunk: to, ...(shown ? { bends } : {}) },
      { name: "holds", arrives: seconds.stays, trunk: to },
      { name: "returns", arrives: seconds.back, trunk: STAND, ...(shown ? { bends: Object.fromEntries(Object.keys(bends).map((joint) => [joint, 0])) } : {}) },
    ],
  };
}

/** Joints alone go to values and back, while the animal stands. */
function shows(bends: Readonly<Record<string, number>>, goes: number, stays: number): IRow {
  return shifts(STAND, { goes, stays, back: goes }, bends);
}

/** A joint goes to and fro. */
function swings(joints: Readonly<Record<string, number>>, times: number, half: number): IRow {
  const bends = (sign: number) => Object.fromEntries(Object.entries(joints).map(([joint, degrees]) => [joint, sign * degrees]));
  return {
    beats: [
      ...Array.from({ length: times }, (_, index) => [{ name: `there${index}`, arrives: half, bends: bends(1) }, { name: `back${index}`, arrives: half, bends: bends(-1) }]).flat(),
      { name: "rests", arrives: half, trunk: STAND, bends: bends(0) },
    ],
  };
}

/** It goes down on its chest and its haunches and gets up again. */
const LIES: IRow = {
  stands: {
    ...between("Fore", "kneels", "props", {}), ...between("Hind", "sinks", "pushes", {}),
  },
  rests: [{ site: "haunches", from: "lies", to: "props", sets: "sinks" }],
  beats: [
    { name: "kneels", arrives: 0.9, trunk: { y: -0.3, pitch: -14 }, bends: { "neck.x": 15 } },
    { name: "sinks", arrives: 0.8, trunk: { y: -0.45, z: -0.05, pitch: -6 }, raised: both("Fore", { y: 0.12, z: -0.15 }) },
    { name: "lies", arrives: 0.8, trunk: { y: -0.72, z: -0.1 }, raised: { ...both("Fore", { y: 0.08, z: -0.2 }), ...both("Hind", { y: 0.08, z: 0.25 }) }, bends: { "neck.x": 5 } },
    { name: "rests", arrives: 1.5, trunk: { y: -0.72, z: -0.1 }, raised: { ...both("Fore", { y: 0.08, z: -0.2 }), ...both("Hind", { y: 0.08, z: 0.25 }) } },
    // The fore feet go out first, and the hind legs push the croup up.
    { name: "props", arrives: 0.7, trunk: { y: -0.45, pitch: 14 }, raised: both("Hind", { y: 0.05, z: 0.1 }) },
    { name: "pushes", arrives: 0.5, trunk: { y: -0.2, pitch: 4 } },
    { name: "stands", arrives: 0.6, trunk: STAND, bends: { "neck.x": 0 } },
  ],
  sees: [{ site: "haunches", at: "rests", most: 0.15 }],
};

/** The hind legs fold until the haunches rest, and the fore legs stay. */
const SITS: IRow = {
  over: FORE,
  stands: { leftHind: [{}, { from: "sits", at: { z: 0.2 }, sets: "folds" }], rightHind: [{}, { from: "sits", at: { z: 0.2 }, sets: "folds" }] },
  rests: [{ site: "haunches", from: "sits", sets: "folds" }],
  beats: [
    { name: "folds", arrives: 0.4, trunk: { y: -0.03, pitch: 12 } },
    { name: "sits", arrives: 0.6, trunk: { y: -0.05, pitch: 45 }, bends: { "neck.x": -20, "tail.x": 20 } },
    { name: "stays", arrives: 1.5, trunk: { y: -0.05, pitch: 45 } },
  ],
  sees: [{ site: "haunches", at: "stays", most: 0.1 }],
};

/** It sinks to one side, rolls over its back and gets to its feet by {@link LIES}. */
const FALLS: IRow = {
  stands: { leftFore: [{ to: "tips" }], rightFore: [{ to: "slips" }], leftHind: [{ to: "tips" }], rightHind: [{ to: "slips" }] },
  beats: [
    { name: "slips", arrives: 0.25, trunk: { y: -0.1, x: 0.1, roll: -15 } },
    { name: "tips", arrives: 0.3, trunk: { y: -0.4, x: 0.35, roll: -50 }, raised: { rightFore: { y: 0.4, x: 0.3 }, rightHind: { y: 0.4, x: 0.3 } } },
    { name: "falls", arrives: 0.3, trunk: { y: -0.72, x: 0.55, roll: -85 }, raised: { leftFore: { y: 0.15, x: -0.2 }, rightFore: { y: 0.45, x: -0.1 }, leftHind: { y: 0.15, x: -0.2 }, rightHind: { y: 0.45, x: -0.1 } }, bends: { "neck.x": 15 } },
    { name: "lies", arrives: 0.8, trunk: { y: -0.72, x: 0.55, roll: -85 } },
  ],
};

/** Fore quarters down, as before a play or a rider: one fore leg goes ahead and the other one kneels. */
const BOWS: IRow = {
  over: HIND,
  stands: { leftFore: [{ to: "gathers" }, { from: "bows", at: { z: 0.25 } }, { from: "rises", at: {} }], rightFore: [{ to: "gathers" }, { from: "rises", at: {} }] },
  beats: [
    { name: "gathers", arrives: 0.4, trunk: { y: -0.03, z: -0.05 } },
    { name: "bows", arrives: 0.8, trunk: { y: -0.1, z: -0.1, pitch: -28 }, raised: { rightFore: { y: 0.05, z: -0.35 } }, bends: { "neck.x": 35 } },
    { name: "holds", arrives: 0.8, trunk: { y: -0.1, z: -0.1, pitch: -28 }, raised: { rightFore: { y: 0.05, z: -0.35 } } },
    { name: "rises", arrives: 0.8, trunk: STAND, bends: { "neck.x": 0 } },
  ],
};

/** It turns about its hind feet, the fore feet stepping round. */
function spins(degrees: number, steps: number, seconds: number): IRow {
  const turn = (degrees * Math.PI) / 180;
  const reach: number = FORE - HIND;
  const place = (share: number): leggedAct.IPlace => ({ x: reach * Math.sin(turn * share), z: reach * (Math.cos(turn * share) - 1) });
  const feet = ["leftFore", "rightFore"] as const;
  const name = (step: number): string => (step === 0 ? "begin" : `step${step}`);
  return {
    over: HIND,
    // Each step crosses with one fore foot, while the other one bears.
    stands: Object.fromEntries(feet.map((foot, side) => [foot, Array.from({ length: steps + 1 }, (_, step) => step).filter((step) => step === 0 || step % 2 === side).map((step, index, all) => ({
      from: name(step), at: place(step / steps), ...(index === 0 ? {} : { sets: name(step - 1) }), to: all[index + 1] === undefined ? null : name(all[index + 1]! - 1),
    }))])),
    beats: Array.from({ length: steps }, (_, index) => ({ name: name(index + 1), arrives: seconds, trunk: { yaw: (degrees * (index + 1)) / steps, y: -0.04 } })),
  };
}

const QUICK = { up: 0.25, stays: 0.1, down: 0.25 } as const;
const SLOW = { up: 0.5, stays: 1.2, down: 0.5 } as const;

const ACTS: Readonly<Record<string, IRow & { readonly kinds: readonly placeBeast.Kind[] }>> = {
  rear: { kinds: ["horse", "foal", "dog"], ...raised(50, 0.08, 0.5) },
  levade: { kinds: ["horse"], ...raised(33, 0.22, 1.2) },
  pesade: { kinds: ["horse"], ...raised(45, 0.12, 1) },
  buck: { kinds: ["horse", "foal", "ox"], ...kicks(0.75, 0.5, 25) },
  kick: { kinds: ["horse"], ...kicks(0.5, 0.75, 14) },
  leap: { kinds: ["horse", "dog", "cat"], ...leaps({ far: 1.6, high: 0.45, flies: 0.55 }) },
  hop: { kinds: ["foal"], ...leaps({ far: 0.6, high: 0.15, flies: 0.3 }) },
  courbette: { kinds: ["horse"], ...leaps({ far: 0.5, high: 0.2, flies: 0.4 }) },
  // The hind feet strike out at the highest point.
  capriole: { kinds: ["horse"], ...leaps({ far: 0.3, high: 0.55, flies: 0.7, strikes: both("Hind", { y: 1, z: -0.6 }) }) },
  startle: { kinds: ["horse", "cat"], ...leaps({ far: -0.4, high: 0.08, flies: 0.25 }) },
  bow: { kinds: ["horse", "dog"], ...BOWS },
  sit: { kinds: ["dog", "cat"], ...SITS },
  lie: { kinds: ["dog", "ox", "horse"], ...LIES },
  fall: { kinds: ["horse"], ...FALLS },
  spin: { kinds: ["horse"], ...spins(90, 4, 0.35) },
  baulk: { kinds: ["horse", "ox"], ...shifts({ z: -0.15, y: -0.08, pitch: 5 }, { goes: 0.25, stays: 0.8, back: 0.7 }, { "neck.x": -20, "head.x": 10 }) },
  "set-back": { kinds: ["horse"], ...shifts({ z: -0.25, y: -0.12, pitch: 8 }, { goes: 0.5, stays: 1, back: 0.8 }, { "neck.x": 15 }) },
  "camp-out": { kinds: ["horse"], ...shifts({ z: 0.15, y: -0.06 }, { goes: 0.8, stays: 1, back: 0.8 }, { "neck.x": -10 }) },
  lean: { kinds: ["horse"], ...shifts({ x: 0.1, roll: -4 }, { goes: 0.6, stays: 1, back: 0.6 }) },
  "lift-fore": { kinds: ["horse"], ...lifts("leftFore", { y: 0.35, z: -0.15 }, SLOW, { x: -0.06, z: -0.05 }) },
  "lift-hind": { kinds: ["horse"], ...lifts("leftHind", { y: 0.3, z: -0.1 }, SLOW, { x: -0.06, z: 0.05 }) },
  "cow-kick": { kinds: ["horse", "ox"], ...lifts("leftHind", { x: 0.3, y: 0.3, z: 0.3 }, QUICK, { x: -0.08, z: 0.04 }) },
  strike: { kinds: ["horse", "cat"], ...lifts("rightFore", { y: 0.45, z: 0.4 }, QUICK, { x: 0.07, z: -0.06 }) },
  stamp: { kinds: ["horse"], ...lifts("rightHind", { y: 0.2 }, { up: 0.2, stays: 0.05, down: 0.12 }, { x: 0.06 }) },
  paw: { kinds: ["horse", "dog"], ...lifts("leftFore", { y: 0.12, z: 0.3 }, QUICK, { x: -0.07, z: -0.04 }) },
  // One hind foot rests on its toe, and the hip of that side is lower.
  rest: { kinds: ["horse"], ...lifts("rightHind", { y: 0.03, z: 0.08 }, SLOW, { x: 0.05, y: -0.02, roll: 3 }) },
  graze: { kinds: ["horse", "ox"], ...shows({ "neck.x": 75, "head.x": -10 }, 1.2, 1.5) },
  "look-up": { kinds: ["horse", "dog", "cat"], ...shows({ "neck.x": -30 }, 0.5, 1) },
  "look-aside": { kinds: ["horse", "dog", "cat"], ...shows({ "neck.y": 50 }, 0.6, 1) },
  "ears-back": { kinds: ["horse"], ...shows({ "leftEar.x": -60, "rightEar.x": -60, "neck.x": 10 }, 0.25, 1) },
  "ears-ahead": { kinds: ["horse", "dog"], ...shows({ "leftEar.x": 25, "rightEar.x": 25 }, 0.25, 1) },
  flehmen: { kinds: ["horse"], ...shows({ "neck.x": -35, "head.x": -20, "lip.x": -70 }, 0.8, 1.5) },
  yawn: { kinds: ["horse", "dog", "cat"], ...shows({ "neck.x": -15, "jaw.x": 20 }, 0.8, 0.8) },
  "tail-up": { kinds: ["horse", "dog"], ...shows({ "tail.x": 60, "tailMiddle.x": 20 }, 0.4, 1) },
  "threaten": { kinds: ["horse"], ...shows({ "neck.x": 30, "leftEar.x": -70, "rightEar.x": -70, "jaw.x": 10 }, 0.35, 0.8) },
  chew: { kinds: ["horse", "ox", "camel"], ...swings({ "jaw.x": 8 }, 5, 0.3) },
  shake: { kinds: ["dog", "horse"], ...swings({ "neck.twist": 25, "tail.y": -20 }, 6, 0.08) },
  "swish": { kinds: ["horse", "ox"], ...swings({ "tail.y": 35, "tailMiddle.y": 20 }, 3, 0.35) },
  wag: { kinds: ["dog"], ...swings({ "tail.y": 40, "tailMiddle.y": 25 }, 6, 0.12) },
};
