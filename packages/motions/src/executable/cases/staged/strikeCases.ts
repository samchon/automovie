import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { BLOWS } from "../../../internal/fight/BLOWS";
import type { IBlow } from "../../../internal/fight/IBlow";
import { strikingEnd } from "../../../internal/fight/strikingEnd";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { v } from "../../../internal/statement/v";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AutoMovieMotionFight } from "../../../templates/activity/striking/AutoMovieMotionFight";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { fightWay } from "./fightWay";
import { jumpWay } from "./jumpWay";
import { limbs } from "./limbs";

/**
 * Blows with fists, elbows, the head, knees and feet at a partner who stands ahead and faces back.
 *
 * Each is a blow of `AutoMovieMotionFight` by its name. The partner is met on the side from which
 * the blow comes.
 */
export function strikeCases(): readonly IStagedCase[] {
  return [
    ...KINDS.map((kind) => struck(`strike-row-${kind}`, { kind })),
    struck("strike-row-jabSouthpaw", { kind: "jab", lead: "right" }), struck("strike-row-roundKickSouthpaw", { kind: "roundKick", lead: "right" }),
    // The general forms of a kick, a knee, a foot and an elbow.
    struck("strike-row-kick", { kind: "roundKick" }), struck("strike-row-knee", { kind: "rearKnee" }), struck("strike-row-footStrike", { kind: "sideKick" }), struck("strike-row-closeStrike", { kind: "leadRisingElbow" }),
    struck("strike-punch-straight", { kind: "jab", on: "sternum", distance: 1 }), beyondReach(), chain(), kneeInTheAir(), jumping(),
    // At nobody.
    ...SIDES.flatMap((lead) => (["cross", "teep"] as const).map((kind) => shadowed(kind, lead))),
  ];
}

const KINDS = Object.keys(BLOWS) as readonly AutoMovieMotionFight.Kind[];
const STRAIGHT = v(0, 0.05, 1);
const FIGHT_STANCE: AutoMovieMotionFight.IStance = {
  still: 0.3, loads: 0.3, passes: 0.12, guard: 0.18, length: 0.342, passLift: 0.053, hipsDrop: 0.064, handArrives: 0.4,
  fist: { arrives: 0.35, out: 0.05, ahead: 0.28 },
};
const FIGHT_TIMING: AutoMovieMotionFight.ITiming = {
  winds: 0.35, finish: 0.3, settles: 0.5, elbowSpread: 3, push: 0.107, sinks: 0.075,
  hopTimes: { hops: 0.12, swapped: 0.14 }, kickTimes: { bears: 0.3, draws: 0.28, lands: 0.3, stands: 0.3, drawLift: 0.321 },
};

/** A blow of a case. */
interface IStruck {
  readonly kind: AutoMovieMotionFight.Kind;

  /** The foot ahead. The left one when absent. */
  readonly lead?: AutoMovieBodySide;

  /** Another part of the partner than the blow usually meets, and metres to the partner. */
  readonly on?: string;
  readonly distance?: number;
}

/** One blow of `a` out of the guard on `b`. */
function struck(name: string, { kind, lead = "left", on, distance = BLOWS[kind].distance / limbs.inLegs(1) }: IStruck): IStagedCase {
  const { kicks = false, faces: [, turned] = [0, 0], elbow, ...row }: IBlow = BLOWS[kind];
  const { side, end, along } = ownOf(kind, lead);
  const met: string = on ?? (lead === "left" ? row.on : row.on.replace(/^(left|right)/, (one) => otherOf(one as AutoMovieBodySide)));
  const low: boolean = /Foot/.test(met);
  return companyCase(name, {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: distance }, facing: 180 }],
    does: () => [
      AutoMovieMotionFight.strike({ id: "strikes", location: here(), from: STAGE_START, body: "a", blow: BLOWS[kind], timing: FIGHT_TIMING, stance: FIGHT_STANCE, lead, against: { body: "b", on: met }, speed: null, ground: GROUND_TOP }),
      // It comes the way its name says, and touches.
      seen.moved(end, "strikes/turn", "strikes/contact", { least: limbs.metre(0.03) }, along), seen.apart(end, onPart("b", met), "strikes/contact", { most: low ? 0.12 : 0.05 }),
      ...(elbow === undefined ? [] : [seen.bent(`${side}LowerArm`, "strikes/contact", ...ELBOWS[elbow]!)]),
      ...(kicks && !low ? [liftedAt(side, "strikes/contact")] : []),
      // Half way round, the back looks at the partner.
      ...(Math.abs(turned) > 200 ? [seen.past("upperBack", "sternum", AXES.ahead, "strikes/turn", { least: limbs.leg(0.054) }), seen.past("sternum", "upperBack", AXES.ahead, "strikes/goes/lands", { least: limbs.leg(0.054) })] : []),
    ],
  });
}

/** Degrees between which the elbow is seen bent, by the degrees that a blow asks for. */
const ELBOWS: Readonly<Record<number, readonly [least: number, most: number]>> = { 16: [0, 35], 18: [0, 35], 60: [30, 90], 80: [55, 105], 85: [65, 105], 130: [115, 148] };

/** What strikes in a blow, on which side and which way. */
function ownOf(kind: AutoMovieMotionFight.Kind, lead: AutoMovieBodySide): { readonly side: AutoMovieBodySide; readonly end: IAutoMovieFrameReference; readonly along: IAutoMovieVector3 } {
  const { own, end, along: { x, y, z } }: IBlow = BLOWS[kind];
  const side: AutoMovieBodySide = own === "lead" ? lead : otherOf(lead);
  return { side, end: strikingEnd("a", side, end), along: AutoMovieGeometryVector3.normalize(v(x * outOf(lead), y, z)) };
}

/** A blow into the air, with the one foot ahead or the other. */
function shadowed(kind: AutoMovieMotionFight.Kind, lead: AutoMovieBodySide): IStagedCase {
  const { end, along } = ownOf(kind, lead);
  return companyCase(`strike-shadow-${kind}-${lead}`, {
    seconds: 3.4, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionFight.strike({ id: "strikes", location: here(), from: STAGE_START, body: "a", blow: BLOWS[kind], timing: FIGHT_TIMING, stance: FIGHT_STANCE, lead, against: null, speed: null, ground: GROUND_TOP }),
      seen.moved(end, "strikes/turn", "strikes/contact", { least: limbs.metre(0.03) }, along), seen.past(end, "hips", AXES.ahead, "strikes/contact", { least: limbs.metre(0.4) }),
    ],
  });
}

function liftedAt(side: AutoMovieBodySide, when: string): IAutoMovieStagingStatement {
  return seen.past(`${side}Sole`, GROUND_TOP, AXES.up, when, { least: limbs.leg(0.054) });
}

/** The partner is five metres away, so the fist stops where the arm ends and the report says so. */
function beyondReach(): IStagedCase {
  return companyCase("strike-punch-beyond-reach", {
    seconds: 2.6, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 5 }, facing: 180 }], misses: ["blow/hits/way/back", "blow/hits/way/arrives"],
    does: () => [
      fightWay({ lead: "left", drives: 0.14, faces: [-5, -14] }), ...fightAct.guards({ arrives: at("goes/guard"), lasts: { left: at("blow/begin") } }),
      ...fightAct.blows({ from: at("goes/guard"), end: fightAct.knuckles("left"), on: onPart("b", "sternum"), back: v(0.08, -0.06, -0.45), along: STRAIGHT, speed: null, preparation: at("goes/winds"), delivery: at("goes/drives"), returns: [fightAct.raised("left")], comes: null }),
      seen.apart("leftPalm", onPart("b", "sternum"), "blow/contact", { least: 3 }),
    ],
  });
}

/** Four fists follow each other on one place, left and right in turn. */
function chain(): IStagedCase {
  const [first, each] = [0.3, 0.14];
  return companyCase("strike-chain-of-punches", {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.9 }, facing: 180 }],
    does: () => [
      fightWay({ lead: "left", winds: first, drives: each, faces: [0, 0] }), ...fightAct.guards({ arrives: at("goes/guard"), shape: "fist", lasts: { left: at("chain1/begin"), right: at("chain2/begin") } }),
      ...[1, 2, 3, 4].flatMap((n) => {
        const side: AutoMovieBodySide = n % 2 === 1 ? "left" : "right";
        return fightAct.blows({
          // A hand sets out again as the other one lands.
          id: `chain${n}`, from: n === 1 ? at("goes/guard") : n === 2 ? at("chain1/turn") : at(`chain${n - 1}/turn`, 0.02), end: fightAct.knuckles(side), on: onPart("b", "sternum"), back: v(0, -0.06, -0.3), along: AXES.ahead, speed: 4.5,
          preparation: n === 1 ? first : each, delivery: each, finish: 0.1, returns: n > 2 ? [fightAct.raised(side)] : [],
        });
      }),
      ...[2, 3, 4].map((n) => seen.past(fightAct.knuckles(n % 2 === 1 ? "left" : "right"), fightAct.knuckles(n % 2 === 1 ? "right" : "left"), AXES.ahead, `chain${n}/contact`, { least: limbs.metre(0.02) })),
    ],
  });
}

/** A knee that drives into nothing, at a place of the scene. */
function kneeInTheAir(): IStagedCase {
  return companyCase("strike-knee-shadow", {
    seconds: 3.4, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionFight.strike({ id: "strikes", location: here(), from: STAGE_START, body: "a", blow: BLOWS.rearKnee, timing: FIGHT_TIMING, stance: FIGHT_STANCE, lead: "left", against: { body: "ground", on: worldAt(v(0, 1.05, 0.85)) }, speed: { value: 5, tolerance: 0.5 }, ground: GROUND_TOP }),
      liftedAt("right", "strikes/contact"), seen.past("rightKnee", "hips", AXES.up, "strikes/contact", { least: 0 }),
    ],
  });
}

/** The heel lands at the top of a jump. */
function jumping(): IStagedCase {
  return companyCase("strike-row-jumpingSideKick", {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 1.4 }, facing: 180 }],
    does: () => [
      jumpWay({ flight: 0.5, ahead: 0.54, kicks: "left" }), ...fightAct.guards({ arrives: at("goes/low") }),
      ...fightAct.blows({ from: at("goes/takeoff"), end: onPart("a", "leftHeel"), on: onPart("b", "abdomen"), back: v(0, -0.15, -0.5), along: STRAIGHT, speed: 6, preparation: 0.09, delivery: at("goes/air") }),
      ...SIDES.map((side) => liftedAt(side, "blow/contact")),
    ],
  });
}
