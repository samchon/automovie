import { AutoMovieArchetypePlyoBox } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_GRAVITY } from "../../../internal/test/staging/STAGE_GRAVITY";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { legSeen } from "./legSeen";
import { promised } from "./promised";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";
import { setCase } from "./setCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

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
    ...SIDES.map(boxJump), broadJump(), tuckJump("tuck-jump", { flight: 0.55, dips: 0.215, knee: [50, 95] }),
    // The author says how deep the dip is.
    tuckJump("tuck-jump-deep-dip", { flight: 0.45, dips: 0.355, knee: [80, 110] }),
  ];
}

/** Onto a box, up to a stand there, and down one foot after the other. */
function boxJump(side: AutoMovieBodySide): IStagedCase {
  const [out, last] = [outOf(side), otherOf(side)] as const;
  const clears = (foot: AutoMovieBodySide) => [footRaised(foot, { y: BOX + 0.08, z: 0.28 })];
  const lowered = { hips: limbs.legs({ x: -0.043 * out, y: 0.022, z: 0.28 }), arms: HANGING } as const;
  const on = (foot: AutoMovieBodySide, n: number, to: string): IContact =>
    ({ a: shifted(onPart("box", "top"), { x: 0.09 * outOf(foot) }), b: onPart("a", `${foot}Sole`), from: `land${n}`, to, sets: null });
  return setCase(`plyometric-box-jump-${side}`, {
    positions: [
      ...setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
        ...jumped(n, { from: 0, flight: FLIGHT, dips: 0.215, feet: SIDES.map((foot) => footRaised(foot, { y: BOX + 0.09, z: 0.33 })), lands: { y: BOX, z: ON } }),
        // It stands before a foot leaves the box again.
        { name: `over${n}`, arrives: 0.3, over: { y: BOX, z: ON }, hips: limbs.legs({ x: -0.075 * out }), arms: HANGING },
        { name: `lowers${n}`, arrives: STEP / 2, over: { y: BOX, z: ON }, hips: limbs.legs({ x: -0.075 * out, y: -0.161, z: -0.108 }), arms: HANGING, feet: clears(side) }, { ...lowered, name: `down${n}`, arrives: STEP / 2 },
        { name: `follows${n}`, arrives: STEP / 2, hips: limbs.legs({ x: 0.054 * out, z: 0.086 }), arms: HANGING, feet: clears(last) }, { name: `home${n}`, arrives: STEP / 2, hips: {}, arms: HANGING },
        { name: `rest${n}`, arrives: PAUSE, hips: {}, arms: HANGING },
      ]),
    ],
    contacts: [
      ...SIDES.flatMap((foot) => setCase.TWICE.flatMap((n) => leaving(foot, n, 0, n === 1 ? { heel: "begin", toes: "begin" } : foot === side ? { heel: "follows1", toes: "down1" } : { heel: "home1", toes: "home1" }))),
      ...setCase.TWICE.flatMap((n) => [on(side, n, `over${n}`), on(last, n, `down${n}`)]),
      ...ends(side, 0, { heel: "follows2", toes: "down2" }), ...ends(last, 0, { heel: "home2", toes: "home2" }),
    ],
    balanced: [
      { bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "over1" }, { bodies: ["a"], from: "home1", to: "low2" },
      { bodies: ["a"], from: "stood2", to: "over2" }, { bodies: ["a"], from: "home2", to: null },
    ],
    beside: () => [placeModel({
      declaration: AutoMovieArchetypePlyoBox.create({ location: here(), id: "box", height: BOX, width: 0.7, depth: 0.5, mass: 19 }), at: { x: 0, y: 0, z: 0.65 }, fixed: true,
    })],
    also: setCase.TWICE.flatMap((n) => [
      ...seen(n, [50, 95]),
      ...SIDES.map((foot) => promised(`the ${foot} toes are over the box at ${n}`, here(), at(`set/air${n}`), { type: "distance", from: onPart("box", "top"), to: onPart("a", `${foot}ToePads`), along: AXES.up }, { least: 0 })),
    ]),
  });
}

/** As many legs ahead as stated, and on from there. */
function broadJump(): IStagedCase {
  return setCase("plyometric-broad-jump", {
    positions: setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => {
      const from: number = (n - 1) * FAR;
      return [
        ...jumped(n, { from: limbs.leg(from), flight: FLIGHT, dips: 0.237, feet: SIDES.map((foot) => footRaised(foot, limbs.legs({ y: 0.215, z: from + FAR / 2 }))), lands: limbs.legs({ z: from + FAR }) }),
        { name: `rest${n}`, arrives: PAUSE, hips: limbs.legs({ z: from + FAR }), arms: HANGING },
      ];
    }),
    contacts: SIDES.flatMap((foot) => [
      ...setCase.TWICE.flatMap((n) => leaving(foot, n, limbs.leg((n - 1) * FAR), n === 1 ? { heel: "begin", toes: "begin" } : { heel: "land1", toes: "land1" })), ...ends(foot, limbs.leg(setCase.TWICE.length * FAR), { heel: "land2", toes: "land2" }),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "rest1" }, { bodies: ["a"], from: "stood2", to: null }],
    also: setCase.TWICE.flatMap((n) => [
      ...seen(n, [50, 100]),
      ...SIDES.map((foot) => promised(`the ${foot} foot lands ahead of the hips at ${n}`, here(), at(`set/land${n}`), { type: "distance", from: onPart("a"), to: onPart("a", `${foot}Sole`), along: AXES.ahead }, { least: 0 })),
    ]),
  });
}

/** Straight up. The thighs come level under the body and open again before the landing. */
function tuckJump(name: string, { flight, dips, knee }: { readonly flight: number; readonly dips: number; readonly knee: readonly [number, number] }): IStagedCase {
  // The feet come up by the height of the jump and by what the legs fold.
  const tucked: number = (STAGE_GRAVITY * flight ** 2) / 8 + 0.31;
  return setCase(`plyometric-${name}`, {
    positions: setCase.TWICE.flatMap((n): readonly setCase.IPosition[] => [
      ...jumped(n, { from: 0, flight, dips, feet: SIDES.map((foot) => footRaised(foot, { y: tucked, z: limbs.leg(0.237) })), lands: {} }), { name: `rest${n}`, arrives: PAUSE, hips: {}, arms: HANGING },
    ]),
    contacts: SIDES.flatMap((foot) => [
      ...setCase.TWICE.flatMap((n) => leaving(foot, n, 0, n === 1 ? { heel: "begin", toes: "begin" } : { heel: "land1", toes: "land1" })), ...ends(foot, 0, { heel: "land2", toes: "land2" }),
    ]),
    balanced: [{ bodies: ["a"], from: "begin", to: "low1" }, { bodies: ["a"], from: "stood1", to: "low2" }, { bodies: ["a"], from: "stood2", to: null }],
    also: setCase.TWICE.flatMap((n) => [...seen(n, knee), ...SIDES.map((foot) => legSeen.levelThigh(foot, `set/air${n}`, 25))]),
  });
}

/** One jump from a place to the next one, up to the stand there. The arms swing up with the push. */
function jumped(n: number, { from, flight, dips, feet, lands }: { readonly from: sized.ILength; readonly flight: number; readonly dips: number; readonly feet: NonNullable<setCase.IPosition["feet"]>; readonly lands: footing.IShift }): readonly setCase.IPosition[] {
  return [
    // The deeper the dip, the farther the hips go back and the trunk ahead.
    { name: `low${n}`, arrives: 0.5, over: { z: from }, hips: limbs.legs({ y: -dips, z: -0.8 * dips }), chest: limbs.legs({ z: 0.108 - 0.3 * dips }), arms: [-35, 10] },
    { name: `takeoff${n}`, arrives: 0.3, hips: null, arms: [150, 10] },
    { name: `air${n}`, arrives: flight / 2, hips: null, feet, arms: [115, 10], sets: `takeoff${n}` }, { name: `land${n}`, arrives: flight / 2, hips: null, arms: [80, 10] },
    { name: `absorbed${n}`, arrives: 0.3, over: lands, hips: limbs.legs({ y: -0.258, z: -0.194 }), chest: limbs.legs({ z: 0.022 }), arms: [80, 10], sets: `land${n}` },
    { name: `stood${n}`, arrives: 0.6, over: lands, hips: {}, arms: HANGING },
  ];
}

/** A foot that stood since some moments, whose heel comes up in the dip and whose ball gives the last push. */
function leaving(foot: AutoMovieBodySide, n: number, z: sized.ILength, since: ISince): readonly IContact[] {
  return borne(foot, z, since, [`low${n}`, `takeoff${n}`]);
}

/** A foot that stands to the end. */
function ends(foot: AutoMovieBodySide, z: sized.ILength, since: ISince): readonly IContact[] {
  return borne(foot, z, since, [null, null]);
}

function borne(foot: AutoMovieBodySide, z: sized.ILength, { heel, toes }: ISince, [heelTo, toesTo]: readonly [string | null, string | null]): readonly IContact[] {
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
    promised(`the ${side} hand is over the head at ${n}`, here(), at(`set/takeoff${n}`), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${side}Palm`), along: AXES.up }, { least: limbs.arm(0.173) }),
    promised(`the ${side} foot is in the air at ${n}`, here(), at(`set/air${n}`), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}ToePads`), along: AXES.up }, { least: limbs.leg(0.054) }),
  ]);
}

/** Seconds in the air, of a step down and of the stand between two jumps. */
const FLIGHT: number = 0.45;
const STEP: number = 0.7;
const PAUSE: number = 0.6;

/** Metres from the ground to the top of the box and ahead to its middle. */
const BOX: number = 0.4;
const ON: number = 0.58;

/** Legs of a jump for distance by who does not train for it. */
const FAR: number = 1.398;
