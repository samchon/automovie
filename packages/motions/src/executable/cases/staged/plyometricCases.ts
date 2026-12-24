import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { promised } from "./promised";
import { setCase } from "./setCase";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Jumps for power off both feet and onto both feet, twice each. Jump `n`, counted from 1, dips to
 * `low<n>`, leaves at `takeoff<n>`, is halfway through the air at `air<n>`, lands at `land<n>`,
 * gives until `absorbed<n>` and stands at `stood<n>`.
 *
 * All metres, degrees and seconds are chosen. How high the body rises follows from the time in
 * the air.
 */
export function plyometricCases(): readonly IStagedCase[] {
  return [
    ...SIDES.map(boxJump), broadJump(), tuckJump("tuck-jump", { flight: 0.55, dips: 0.2, knee: [50, 95] }),
    // The author says how deep the dip is.
    tuckJump("tuck-jump-deep-dip", { flight: 0.45, dips: 0.33, knee: [80, 110] }),
  ];
}

/** Onto a box, up to a stand there, and down one foot after the other. */
function boxJump(side: AutoMovieHumanSide): IStagedCase {
  const [out, last] = [side === "left" ? 1 : -1, side === "left" ? "right" : "left"] as const;
  const clears = (foot: AutoMovieHumanSide) => [footRaised(foot, { y: BOX + 0.08, z: 0.28 })];
  const lowered = { hips: { x: -0.04 * out, y: 0.02, z: 0.26 }, arms: HANGING } as const;
  const on = (foot: AutoMovieHumanSide, n: number, to: string): IContact =>
    ({ a: shifted(onPart("box", "surface"), { x: foot === "left" ? 0.09 : -0.09 }), b: onPart("a", `${foot}Sole`), from: `land${n}`, to, sets: null });
  return setCase(`plyometric-box-jump-${side}`, {
    positions: [
      ...TWICE.flatMap((n): readonly setCase.IPosition[] => [
        ...jumped(n, { from: 0, flight: FLIGHT, dips: 0.2, feet: SIDES.map((foot) => footRaised(foot, { y: BOX + 0.09, z: 0.33 })), lands: { y: BOX, z: ON } }),
        // It stands before a foot leaves the box again.
        { name: `over${n}`, arrives: 0.3, hips: { x: -0.07 * out, y: BOX, z: ON }, arms: HANGING },
        { name: `lowers${n}`, arrives: STEP / 2, hips: { x: -0.07 * out, y: BOX - 0.15, z: ON - 0.1 }, arms: HANGING, feet: clears(side) }, { ...lowered, name: `down${n}`, arrives: STEP / 2 },
        { name: `follows${n}`, arrives: STEP / 2, hips: { x: 0.05 * out, z: 0.08 }, arms: HANGING, feet: clears(last) }, { name: `home${n}`, arrives: STEP / 2, hips: {}, arms: HANGING },
        { name: `rest${n}`, arrives: PAUSE, hips: {}, arms: HANGING },
      ]),
    ],
    contacts: [
      ...SIDES.flatMap((foot) => TWICE.flatMap((n) => leaving(foot, n, 0, n === 1 ? { heel: "begin", toes: "begin" } : foot === side ? { heel: "follows1", toes: "down1" } : { heel: "home1", toes: "home1" }))),
      ...TWICE.flatMap((n) => [on(side, n, `over${n}`), on(last, n, `down${n}`)]),
      ...ends(side, 0, { heel: "follows2", toes: "down2" }), ...ends(last, 0, { heel: "home2", toes: "home2" }),
    ],
    balanced: [
      { bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "over1" }, { bodies: ["a"], from: "home1", to: "low2" },
      { bodies: ["a"], from: "stood2", to: "over2" }, { bodies: ["a"], from: "home2", to: null },
    ],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", kind: "wood", height: BOX, width: 0.7, depth: 0.5, mass: 19 }), at: { x: 0, y: 0, z: 0.65 }, fixed: true,
    })],
    also: TWICE.flatMap((n) => [
      ...seen(n, [50, 95]),
      ...SIDES.map((foot) => promised(`the ${foot} toes are over the box at ${n}`, here(), at(`set/air${n}`), { type: "distance", from: onPart("box", "surface"), to: onPart("a", `${foot}ToePads`), along: UPWARD }, { least: 0 })),
    ]),
  });
}

/** As far ahead as stated, and on from there. */
function broadJump(): IStagedCase {
  return setCase("plyometric-broad-jump", {
    positions: TWICE.flatMap((n): readonly setCase.IPosition[] => {
      const from: number = (n - 1) * FAR;
      return [
        ...jumped(n, { from, flight: FLIGHT, dips: 0.22, feet: SIDES.map((foot) => footRaised(foot, { y: 0.2, z: from + FAR / 2 })), lands: { z: from + FAR } }),
        { name: `rest${n}`, arrives: PAUSE, hips: { z: from + FAR }, arms: HANGING },
      ];
    }),
    contacts: SIDES.flatMap((foot) => [
      ...TWICE.flatMap((n) => leaving(foot, n, (n - 1) * FAR, n === 1 ? { heel: "begin", toes: "begin" } : { heel: "land1", toes: "land1" })), ...ends(foot, TWICE.length * FAR, { heel: "land2", toes: "land2" }),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "rest1" }, { bodies: ["a"], from: "stood2", to: null }],
    also: TWICE.flatMap((n) => [
      ...seen(n, [50, 100]),
      ...SIDES.map((foot) => promised(`the ${foot} foot lands ahead of the hips at ${n}`, here(), at(`set/land${n}`), { type: "distance", from: onPart("a"), to: onPart("a", `${foot}Sole`), along: AHEAD }, { least: 0 })),
    ]),
  });
}

/** Straight up. The thighs come level under the body and open again before the landing. */
function tuckJump(name: string, { flight, dips, knee }: { readonly flight: number; readonly dips: number; readonly knee: readonly [number, number] }): IStagedCase {
  // The feet come up by the height of the jump and by what the legs fold.
  const tucked: number = (9.81 * flight ** 2) / 8 + 0.31;
  return setCase(`plyometric-${name}`, {
    positions: TWICE.flatMap((n): readonly setCase.IPosition[] => [
      ...jumped(n, { from: 0, flight, dips, feet: SIDES.map((foot) => footRaised(foot, { y: tucked, z: 0.22 })), lands: {} }), { name: `rest${n}`, arrives: PAUSE, hips: {}, arms: HANGING },
    ]),
    contacts: SIDES.flatMap((foot) => [
      ...TWICE.flatMap((n) => leaving(foot, n, 0, n === 1 ? { heel: "begin", toes: "begin" } : { heel: "land1", toes: "land1" })), ...ends(foot, 0, { heel: "land2", toes: "land2" }),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "low2" }, { bodies: ["a"], from: "stood2", to: null }],
    also: TWICE.flatMap((n) => [...seen(n, knee), ...SIDES.map((foot) => legSeen.levelThigh(foot, `set/air${n}`, 25))]),
  });
}

/** One jump from a place to the next one, up to the stand there. The arms swing up with the push. */
function jumped(n: number, { from, flight, dips, feet, lands }: { readonly from: number; readonly flight: number; readonly dips: number; readonly feet: NonNullable<setCase.IPosition["feet"]>; readonly lands: footing.IShift }): readonly setCase.IPosition[] {
  const { y = 0, z = 0 } = lands;
  return [
    // The deeper the dip, the farther the hips go back and the trunk ahead.
    { name: `low${n}`, arrives: 0.5, hips: { y: -dips, z: from - 0.8 * dips }, chest: { z: from + 0.1 - 0.3 * dips }, arms: [-35, 10] },
    { name: `takeoff${n}`, arrives: 0.3, hips: null, arms: [150, 10] },
    { name: `air${n}`, arrives: flight / 2, hips: null, feet, arms: [115, 10], sets: `takeoff${n}` }, { name: `land${n}`, arrives: flight / 2, hips: null, arms: [80, 10] },
    { name: `absorbed${n}`, arrives: 0.3, hips: { y: y - 0.24, z: z - 0.18 }, chest: { z: z + 0.02 }, arms: [80, 10], sets: `land${n}` },
    { name: `stood${n}`, arrives: 0.6, hips: { y, z }, arms: HANGING },
  ];
}

/** A foot that stood since some moments, whose heel comes up in the dip and whose ball gives the last push. */
function leaving(foot: AutoMovieHumanSide, n: number, z: number, since: ISince): readonly IContact[] {
  return borne(foot, z, since, [`low${n}`, `takeoff${n}`]);
}

/** A foot that stands to the end. */
function ends(foot: AutoMovieHumanSide, z: number, since: ISince): readonly IContact[] {
  return borne(foot, z, since, [null, null]);
}

function borne(foot: AutoMovieHumanSide, z: number, { heel, toes }: ISince, [heelTo, toesTo]: readonly [string | null, string | null]): readonly IContact[] {
  // A heel that comes later than its toes goes down over them.
  return [footing(`${foot}Heel`, { z }, { from: heel, to: heelTo, sets: heel === toes ? null : toes }), footing(`${foot}ToePads`, { z }, { from: toes, to: toesTo, sets: null })];
}

/** Since which positions heel and toes bear. */
interface ISince {
  readonly heel: string;
  readonly toes: string;
}

/** The knees bend in the dip and at the landing, and the hands go from behind the hips to over the head. */
function seen(n: number, [least, most]: readonly [number, number]): readonly IAutoMovieStagingStatement[] {
  return SIDES.flatMap((side) => [
    legSeen.bent(side, `set/low${n}`, least, most), legSeen.bent(side, `set/takeoff${n}`, -2, 30), legSeen.bent(side, `set/absorbed${n}`, 50, 105),
    promised(`the ${side} hand is over the head at ${n}`, here(), at(`set/takeoff${n}`), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${side}Palm`), along: UPWARD }, { least: 0.1 }),
    promised(`the ${side} foot is in the air at ${n}`, here(), at(`set/air${n}`), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}ToePads`), along: UPWARD }, { least: 0.05 }),
  ]);
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const TWICE: readonly number[] = [1, 2];
const UPWARD = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const HANGING = [0, 5] as const;

/** Seconds in the air, of a step down and of the stand between two jumps. */
const FLIGHT: number = 0.45;
const STEP: number = 0.7;
const PAUSE: number = 0.6;

/** Metres from the ground to the top of the box, ahead to its middle, and of a jump for distance by who does not train for it. */
const BOX: number = 0.4;
const ON: number = 0.58;
const FAR: number = 1.3;
