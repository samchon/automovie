import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import type { handAt } from "./handAt";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { otherOf } from "../../../internal/whole-body/otherOf";

/**
 * Figures of ballet: a small and a deep bend of the turned-out knees, a rise onto the balls of the
 * feet, turns on one foot with a head that stays on its spot, and a leg held up behind.
 *
 * All degrees and shares of the limbs are chosen.
 *
 * The heels of the first position stand side by side at stated places, a hand's breadth apart at most.
 */
export function balletCases(): readonly IStagedCase[] {
  return [bent("plie", FIRST, -0.14, 0.12, [bodySeen.apart("leftHeel", "rightHeel", "set/straighten", { most: limbs.leg(0.129) })]), bent("grand-plie", SECOND, -0.43, 0.22), rises(), pirouette("", "right", 2), pirouette("-left", "left", 1), arabesque()];
}

/** Both feet turned out by 45 degrees, heel beside heel, and more than a foot apart. */
type IStance = Pick<stanceWay.IStance, "left" | "right">;
const FIRST: IStance = { left: { x: 0, turn: 45 }, right: { x: 0, turn: -45 } };
const SECOND: IStance = { left: { x: 0.18, turn: 45 }, right: { x: -0.18, turn: -45 } };

/** Arms low before the body, out to the sides, before the breast and round over the head. */
const LOW: handAt.IPlace = { ...limbs.reach(0.207, -0.517, 0.345), fingers: { x: -0.8, y: -0.6, z: 0.1 }, palm: { x: 0, y: 0.3, z: -1 } };
const OPEN: handAt.IPlace = { ...limbs.reach(1.069, 0.207, 0.276), fingers: { x: 1, y: -0.2, z: 0.3 }, palm: AXES.ahead };
const BEFORE: handAt.IPlace = { ...limbs.reach(0.138, 0.086, 0.621), fingers: { x: -0.95, y: 0, z: 0.1 }, palm: AXES.back };
const OVER: handAt.IPlace = { ...limbs.reach(0.207, 1.069, 0.241), fingers: { x: -0.7, y: 0.7, z: 0 }, palm: AXES.down };
const placed = (place: handAt.IPlace) => ({ arms: HANGING, hands: onSides({ at: place, fingers: FINGERS.eased }) });

/** The hips sink straight between feet that stay flat, and come up again. `also` is what this bend promises beside that. */
function bent(name: string, stance: IStance, sinks: number, opens: number, also: readonly IAutoMovieStagingStatement[] = []): IStagedCase {
  const way = stanceWay.into({ ...stance, pose: { hips: {}, ...placed(LOW) } });
  return setCase(`dance-ballet-${name}`, {
    positions: [...way.positions, { name: "sink", arrives: 0.4, hips: {}, ...placed(LOW) }, { name: "straighten", arrives: 1.3, hips: limbs.legs({ y: sinks }), ...placed(OPEN) }, { name: "straight", arrives: 1.3, hips: {}, ...placed(LOW) }, { name: "stood", arrives: 0.3, hips: {}, ...placed(LOW) }],
    contacts: [...way.contacts, ...way.on(null)], balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: null }],
    also: [
      bodySeen.moved("hips", "set/sink", "set/straighten", { least: limbs.leg(sinks - 0.053), most: limbs.leg(sinks + 0.053) }, AXES.up), bodySeen.moved("hips", "set/sink", "set/stood", { most: limbs.leg(0.032) }),
      ...SIDES.flatMap((side) => {
        const out = AXES[side];
        return [
          // The knees open over the toes, which point out.
          bodySeen.past(`${side}LowerLeg`, `${side}Heel`, out, "set/straighten", { least: opens }), bodySeen.past(`${side}ToePads`, `${side}Heel`, out, "set/straighten", { least: limbs.leg(0.087) }), bodySeen.moved(`${side}Sole`, "set/sink", "set/stood", { most: limbs.leg(0.021) }),
        ];
      }),
      ...also,
    ],
  });
}

/** Both heels leave the ground at once, and the body stands on the balls of the feet. */
function rises(): IStagedCase {
  const way = stanceWay.into({ ...SECOND, pose: { hips: {}, ...placed(LOW) } });
  const up = { hips: limbs.legs({ y: 0.075 }), ...placed(OVER) } as const;
  return setCase("dance-ballet-releve", {
    positions: [
      ...way.positions, { name: "rise", arrives: 0.4, hips: {}, ...placed(LOW) }, { name: "balance", arrives: 0.8, ...up }, { name: "lower", arrives: 1.2, ...up },
      { name: "lowered", arrives: 0.8, hips: {}, ...placed(LOW) }, { name: "stood", arrives: 0.3, hips: {}, ...placed(LOW) },
    ],
    contacts: [...way.contacts, ...way.on("rise"), ...SIDES.map((side) => stanceWay.stays(`${side}ToePads`, { from: "rise", to: null, sets: null }))],
    balanced: [...(way.balanced ?? []), { bodies: ["a"], from: "stance", to: null }],
    also: SIDES.flatMap((side) => [
      bodySeen.past(`${side}Heel`, `${side}ToePads`, AXES.up, ["set/balance", "set/lower"], { least: limbs.leg(0.065) }), bodySeen.past(`${side}Palm`, "crown", AXES.up, ["set/balance", "set/lower"], { least: 0 }), bodySeen.past(`${side}Heel`, GROUND_TOP, AXES.up, "set/stood", { most: limbs.leg(0.01) }),
    ]),
  });
}

/**
 * Whole turns on the ball of one foot toward the other leg, whose toes are at the knee. The face
 * stays ahead as long as the neck allows and whips round when it no longer does.
 */
function pirouette(name: string, side: AutoMovieBodySide, turns: number): IStagedCase {
  const [stands, sign, out]: readonly [AutoMovieBodySide, number, number] = side === "right" ? ["left", -1, 1] : ["right", 1, -1];
  const start = held(onPart("a"), STAGE_START);
  const [quarter, begin] = [0.13, 0.3] as const;
  /** The hips over the ball of the foot, so many degrees toward the working leg. */
  const over = (degrees: number, y: number): IAutoMovieMotionPlacing => ({ frame: onPart("a"), in: start, place: { x: 0.09 * out, y, z: 0.1 }, facing: turnedTo(sign * degrees), spread: { distance: 0.05, angle: 10 } });
  const faces = (degrees: number): IAutoMovieMotionPlacing => ({ frame: onPart("a", "head"), in: held(onPart("a", "head"), STAGE_START), facing: turnedTo(sign * degrees), spread: { distance: 0.05, angle: 12 } });
  const drawn: IAutoMovieMotionPlacing = { frame: onPart("a", `${side}Foot`), in: onPart("a"), place: limbs.legs({ x: -0.043 * out, y: -0.452, z: 0.194 }), spread: { distance: 0.05, angle: 25 } };
  // The head leaves its spot after the body has gone and is back before it.
  const quarters = Array.from({ length: turns }, (_, index) => [
    beat(`whip${index + 1}`, index === 0 ? 1.5 * quarter : quarter, { root: over(90, 0.06), named: [drawn, faces(20)] }), beat(`half${index + 1}`, quarter, { root: over(180, 0.06), named: [drawn, faces(250)] }),
    beat(`home${index + 1}`, quarter, { root: over(270, 0.06), named: [drawn, faces(340)] }), beat(`round${index + 1}`, quarter, { root: over(0, 0.06), named: [drawn, faces(0)] }),
  ]).flat();
  const ends: string = `round${turns}`;
  const flat = (foot: string, from: string, to: string | null) => FOOT_PARTS.map((part) => footing(`${foot}${part}`, {}, { from, to, sets: null }));
  const spins: number = quarter * (4 * turns + 0.5);
  return handCase(`dance-ballet-pirouette${name}`, {
    back: 0.7,
    strokes: [
      { arrives: 0.7, hands: { [side]: { at: BEFORE, fingers: FINGERS.eased }, [stands]: { at: OPEN, fingers: FINGERS.eased } } }, { arrives: 1.5 * quarter, lasts: spins - 1.5 * quarter, hands: onSides({ at: BEFORE, fingers: FINGERS.eased }) },
      { arrives: 0.35, hands: onSides({ at: OPEN, fingers: FINGERS.eased }) },
    ],
    stands: () => [AutoMovieMotionPassage.course({
      id: "set", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "load" }, { bodies: ["a"], from: "land", to: null }],
      beats: [
        beat("still", begin, { root: { ...over(0, 0), place: ORIGIN }, sets: "begin" }), beat("load", 0.7, { root: { ...over(-10, -0.09), place: { x: 0.03 * out, y: -0.09, z: 0.02 } }, named: [faces(0)] }), ...quarters,
        beat("land", 0.35, { root: { ...over(0, -0.06), place: { x: 0, y: -0.06, z: 0 } }, named: [faces(0)] }), beat("stood", 0.7, { root: { ...over(0, 0), place: ORIGIN } }),
      ],
      contacts: [
        ...flat(side, "begin", "load"), ...flat(stands, "begin", "load"), stanceWay.stays(`${stands}ToePads`, { from: "load", to: "land", sets: null }, true),
        ...flat(stands, "land", null), ...flat(side, "land", null),
      ],
    })],
    also: [
      ...Array.from({ length: turns }, (_, index) => [
        // The body turns to the side of the working leg, and the face is on its spot at both ends.
        bodySeen.past("sternum", "upperBack", AXES[side], `set/whip${index + 1}`, { least: limbs.leg(0.108) }), bodySeen.past("sternum", "upperBack", AXES[otherOf(side)], `set/home${index + 1}`, { least: limbs.leg(0.108) }),
        ...["whip", "home", "round"].map((when) => promised(`the face is on the spot at ${when}${index + 1}`, here(), at(`set/${when}${index + 1}`), { type: "angle", a: { type: "world" }, axisA: AXES.ahead, b: onPart("a", "head"), axisB: AXES.ahead }, { most: 35 })),
      ]).flat(),
      bodySeen.past(`${side}Foot`, `${stands}Foot`, AXES.up, ["set/whip1", `set/home${turns}`], { least: limbs.leg(0.216) }), bodySeen.moved(`${stands}ToePads`, "set/load", `set/${ends}`, { most: limbs.leg(0.043) }), bodySeen.past("sternum", "upperBack", AXES.ahead, "set/stood", { least: limbs.leg(0.108) }),
    ],
  });
}

/** One straight leg goes up behind over the other one, with one arm ahead and one aside. */
function arabesque(): IStagedCase {
  const [over, foot] = [{ x: 0.09, y: -0.01, z: 0.05 }, onPart("a", "rightFoot")] as const;
  const behind = (y: number, z: number): IAutoMovieMotionPlacing => ({ frame: foot, in: held(foot, STAGE_START), place: { x: 0.05, y, z }, spread: { distance: 0.05, angle: 25 } });
  const lines = { arms: HANGING, hands: { left: { at: { ...limbs.reach(0.172, 0.379, 1.034), fingers: { x: -0.1, y: 0.1, z: 1 }, palm: AXES.down }, fingers: FINGERS.eased }, right: { at: { ...OPEN, palm: AXES.down }, fingers: FINGERS.eased } } } as const;
  const up = { ...lines, hips: over, chest: limbs.legs({ x: 0.097, z: 0.237 }), feet: [behind(0.6, -0.72)] } as const;
  return setCase("dance-ballet-arabesque", {
    positions: [
      { name: "loads", arrives: 0.4, hips: over, ...placed(LOW) }, { name: "brushes", arrives: 0.4, hips: over, ...lines, feet: [behind(0.06, -0.35)] }, { ...up, name: "poise", arrives: 1 }, { ...up, name: "held", arrives: 1.6 },
      { name: "lowers", arrives: 0.9, hips: over, ...placed(LOW), feet: [footRaised("right", limbs.legs({ y: 0.054, z: -0.108 }))] }, { name: "stood", arrives: 0.4, hips: {}, ...placed(LOW) },
    ],
    contacts: FOOT_PARTS.flatMap((part) => [footing(`left${part}`, {}, { from: "begin", to: null, sets: null }), footing(`right${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`right${part}`, {}, { from: "stood", to: null, sets: null })]),
    balanced: ALWAYS,
    also: [
      bodySeen.past("rightFoot", "abdomen", AXES.back, ["set/poise", "set/held"], { least: limbs.leg(0.538) }), bodySeen.leans("rightUpperLeg", "rightFoot", AXES.down, ["set/poise", "set/held"], { least: 60, most: 90 }), bodySeen.bent("leftLowerLeg", ["set/poise", "set/held"], -5, 12),
      // The trunk is more upright than level.
      bodySeen.leans("hips", "neck", AXES.up, ["set/poise", "set/held"], { most: 45 }), bodySeen.moved("leftSole", "set/still", "set/stood", { most: limbs.leg(0.021) }),
    ],
  });
}

/** Degrees from -180 to 180. */
function turnedTo(degrees: number): number {
  return degrees > 180 ? degrees - 360 : degrees < -180 ? degrees + 360 : degrees;
}
