import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { v } from "../../../internal/statement/v";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { fightAct } from "./fightAct";
import { fightWay } from "./fightWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { limbs } from "./limbs";

type IAnswer = AutoMovieMotionStriking.IDefend.IAnswer;

/**
 * The person `b` answers a blow of the person `a`: a hand, a forearm, an elbow or a shin comes into
 * its way, or the head leaves its line. The blow goes where the partner would have been.
 *
 * The answering person faces -Z, so that person's left is at -X.
 */
export function defenceCases(): readonly IStagedCase[] {
  return [
    // The back of each hand on its own cheek.
    defence("cover", { blow: JAB, on: "chin", hands: SIDES, answers: SIDES.map(toCheek), shows: SIDES.map((side) => seen.apart(own(`${side}HandBack`), own(`${side}Cheek`), "defend/arrival", { most: 0.05 })) }),
    // The palm of the side to which the fist comes is a forearm before the chin.
    defence("parry", { blow: JAB, on: "chin", hands: ["right"], shape: "flat", answers: [before("rightPalm", { x: 0.02, y: 0.3, z: 0.34 }, { x: 0.3, y: 0, z: 1 })], shows: [seen.apart(own("rightPalm"), own("chin"), "defend/arrival", { least: limbs.metre(0.18, "b"), most: limbs.metre(0.34, "b") })] }),
    defence("highBlock", {
      blow: HOOK, on: "rightTemple", hands: ["right"], answers: [before("rightPalm", { x: -0.13, y: 0.46, z: 0.1 }, { x: 1, y: 0, z: 0 })], shows: [seen.past(own("rightPalm"), own("rightTemple"), AXES.up, "defend/arrival", { least: 0 })],
    }),
    defence("elbowBlock", { blow: ROUND_KICK, on: "leftRibs", hands: ["left"], answers: [{ end: own("leftElbow"), target: shifted(own("leftRibs"), { y: 0.03 }), stance: UNSTATED }], shows: [seen.apart(own("leftElbow"), own("leftRibs"), "defend/arrival", { most: limbs.metre(0.06, "b") })] }),
    // The knee comes to the height of the hip over a folded shin.
    defence("check", {
      blow: ROUND_KICK, on: "leftThighOuter", hands: [], lifts: "left", answers: [
        { end: own("leftKnee"), target: bodyWish.spot("b", { x: 0.14, y: 0.93, z: 0.36 }), stance: UNSTATED }, { end: own("leftSole"), target: bodyWish.spot("b", { x: 0.14, y: 0.44, z: 0.32 }), stance: UNSTATED },
      ],
      shows: [seen.past(own("leftKnee"), own("leftUpperLeg"), AXES.up, "defend/arrival", { least: limbs.metre(-0.09, "b") }), seen.past(own("leftSole"), onPart("ground", "top"), AXES.up, "defend/arrival", { least: limbs.metre(0.1, "b") })],
    }),
    // The head leaves the line sideways, down under it, or back out of its reach.
    defence("slip", { blow: CROSS, on: "chin", hands: [], evades: true, answers: [headTo({ x: 0.2, y: -0.06, z: 0.06 })], shows: [headGoes({ x: -1, y: 0, z: 0 }, 0.12)] }),
    defence("roll", { blow: HOOK, on: "rightJaw", hands: [], evades: true, answers: [headTo({ x: 0.04, y: -0.3, z: 0.1 })], shows: [headGoes({ x: 0, y: -1, z: 0 }, 0.18)] }),
    defence("sway", { blow: JAB, on: "chin", hands: [], evades: true, answers: [headTo({ y: -0.04, z: -0.2 })], shows: [headGoes(AXES.ahead, 0.12)] }),
    // One hand alone, with times of its own.
    defence("authored", { blow: JAB, on: "chin", hands: ["left"], times: [0.12, 0.25], answers: [before("leftPalm", { x: -0.02, y: 0.3, z: 0.32 }, { x: -0.3, y: 0, z: 1 })], shows: [] }),
  ];
}

/** A blow of the person ahead, as `strikeCases` states it. */
interface IBlow extends Pick<fightAct.IBlow, "end" | "back" | "along" | "chest"> {
  readonly speed: number;
  readonly distance: number;
  readonly drives: number;
  readonly faces: readonly [number, number];

  /** The hand that leaves the guard, or the foot that leaves the ground. */
  readonly hand?: AutoMovieBodySide;
  readonly kicks?: AutoMovieBodySide;
}

const JAB: IBlow = { end: fightAct.knuckles("left"), hand: "left", distance: 1.02, back: v(0.08, -0.06, -0.45), along: v(0, 0.05, 1), speed: 6, drives: 0.14, chest: [-12, -35], faces: [-5, -14] };
const CROSS: IBlow = { end: fightAct.knuckles("right"), hand: "right", distance: 1.08, back: v(-0.12, -0.06, -0.5), along: v(0, 0.05, 1), speed: 8, drives: 0.14, chest: [-25, 40], faces: [-10, 16] };
const HOOK: IBlow = { end: fightAct.knuckles("left"), hand: "left", distance: 0.85, back: v(0.3, -0.08, -0.2), along: v(-0.95, 0, 0.3), speed: 7, drives: 0.14, chest: [20, -45], faces: [8, -18] };
const ROUND_KICK: IBlow = { end: onPart("a", "rightShin"), kicks: "right", distance: 1.15, back: v(-0.4, -0.3, -0.35), along: v(0.75, 0.1, 0.65), speed: 9, drives: 0.17, faces: [15, 60] };

interface IDefence {
  readonly blow: IBlow;

  /** Where the blow goes. */
  readonly on: string;

  /** The hands that leave the guard for the answer, and the shape of both. */
  readonly hands: readonly AutoMovieBodySide[];
  readonly shape?: "fist" | "flat";
  readonly answers: readonly IAnswer[];

  /** Whether the blow goes by. Else what is in its way stops it. */
  readonly evades?: boolean;

  /** A foot that leaves the ground. */
  readonly lifts?: AutoMovieBodySide;

  /** Seconds until the answer sets out and from there until it is there. */
  readonly times?: readonly [reads: number, arrives: number];
  readonly shows: readonly IAutoMovieStagingStatement[];
}

function defence(name: string, { blow, on, hands, shape = "fist", answers: [first, ...others], evades = false, lifts, times: [reads, arrives] = [0.15, 0.25], shows }: IDefence): IStagedCase {
  const { distance, drives, kicks = null, hand, faces, end, speed, ...given } = blow;
  const from = at(kicks === null ? "goes/guard" : "goes/bears");
  // The frame is read where the partner would be without the answer, so it leads no blow.
  const target: IAutoMovieFrameReference = { type: "base", frame: onPart("b", on), without: ["defend"] };
  return companyCase(`strike-defend-${name}`, {
    seconds: 3.4, persons: [{ id: "a", moves: true }, { id: "b", at: v(0, 0, distance), facing: 180, moves: lifts !== undefined }],
    ...(evades ? {} : { misses: ["blow/hits/way/arrives"] as const }),
    does: () => [
      fightWay({ lead: "left", kicks, drives, faces }), ...fightAct.guards({ arrives: at("goes/guard"), ...(hand === undefined ? {} : { lasts: { [hand]: at("blow/begin") } }) }),
      ...fightAct.guards({ person: "b", shape, arrives: at("goes/guard"), lasts: Object.fromEntries(hands.map((side) => [side, at("defend/read")])) }), ...(lifts === undefined ? [] : bearsOn(lifts)),
      ...fightAct.blows({ ...given, from, end, on: target, speed: evades ? speed : null, preparation: at("goes/winds"), delivery: at("goes/drives"), returns: hand === undefined ? [] : [fightAct.raised(hand)], comes: evades ? 0.05 : null }),
      AutoMovieMotionStriking.defend({
        id: "defend", location: here(), from, reads, goes: null, answers: [first!, ...others], arrives, contact: at("blow/contact"), lasts: 0.2, stance: UNSTATED,
        returns: [
          ...hands.map((side) => fightAct.raised(side, { person: "b" })), ...(evades ? [{ end: own("head"), target: held(own("head"), STAGE_START), arrives: 0.4, stance: UNSTATED }] : []),
          ...(lifts === undefined ? [] : [{ end: own(`${lifts}Sole`), target: held(own(`${lifts}Sole`), STAGE_START), arrives: 0.4, stance: UNSTATED }]),
        ],
      }),
      // Nothing comes to the place that was meant.
      seen.apart(end, own(on), ["defend/read", "defend/leaves"], { least: limbs.metre(0.03, "b") }), ...shows,
    ],
  });
}

/** One foot leaves the ground with the answer and is down again behind it, while the other one bears the person `b`. */
function bearsOn(lifts: AutoMovieBodySide): readonly IAutoMovieStagingStatement[] {
  const stands = (id: string, side: AutoMovieBodySide, from: ReturnType<typeof at>, lasts: ReturnType<typeof at> | null) => {
    const [heel, toes] = FOOT_PARTS.map((part) => ({ a: onPart("ground", "top"), b: own(`${side}${part}`), hold: keptFrom(STAGE_START) }));
    return AutoMovieMotionContact.bear({ id, location: here(), from, lasts, balanced: [], pose: UNSTATED, ends: [heel!, toes!] });
  };
  return [
    stands("b bears", otherOf(lifts), at(STAGE_START.id, 0), null), stands("b waits", lifts, at(STAGE_START.id, 0), at("defend/read")), stands("b is down", lifts, at("defend/end"), null),
    // The weight goes over the foot that bears before the other one leaves.
    bodyWish.goes("the weight goes over", "b", undefined, { at: at("defend/read"), from: at("goes/guard") }, { x: -0.08 * outOf(lifts) }),
  ];
}

function toCheek(side: AutoMovieBodySide): IAnswer {
  return { end: own(`${side}HandBack`), target: facing(own(`${side}Cheek`)), hold: tilted(50), stance: UNSTATED };
}

/** A palm at a place of the chest, looking along a direction, both in the axes of its own person. */
function before(end: string, position: IAutoMovieVector3, normal: IAutoMovieVector3): IAnswer {
  return { end: own(end), target: shifted(own("chest"), limbs.metres(position, "b"), bodyWish.turnTo(normal, { x: 0, y: 1, z: 0 })), hold: tilted(35), stance: UNSTATED };
}

/** The head goes to the left, up and ahead of where it was. */
function headTo(shift: { readonly x?: number; readonly y?: number; readonly z?: number }): IAnswer {
  return { end: own("head"), target: shifted(held(own("head"), STAGE_START), limbs.metres(shift, "b")), stance: UNSTATED };
}

function headGoes(along: IAutoMovieVector3, least: number): IAutoMovieStagingStatement {
  return seen.moved(own("head"), "defend/read", "defend/arrival", { least: limbs.metre(least, "b") }, along);
}

function own(part: string) {
  return onPart("b", part);
}
