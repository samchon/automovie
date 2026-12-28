import { AutoMovieArchetypeJavelin, AutoMovieArchetypeProjectile } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieModelDeclaration, IAutoMoviePartModel, IAutoMovieStagingBody, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bounded } from "../../../internal/statement/bounded";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { beat } from "../../../internal/whole-body/beat";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { AutoMovieMotionThrowing } from "../../../templates/activity/sport/AutoMovieMotionThrowing";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { setCase } from "./setCase";

/**
 * One throw out of a stride for things that differ in the way of the hand, the grip and the release:
 * a javelin that flies far, a stone at a mark, and a grenade in a high arc to a place on the ground.
 *
 * All sizes, degrees, seconds and speeds are chosen.
 */
export function missileCases(): readonly IStagedCase[] {
  return [...SIDES.flatMap(javelin), ...SIDES.flatMap(stone), grenade("right")];
}

/** What is thrown, how it lies in the hand, and how it leaves. All places are stated for the right hand. */
interface IMissile {
  readonly declaration: IAutoMovieModelDeclaration | IAutoMoviePartModel;

  /** Its site in the hand. */
  readonly held: IAutoMovieFrameReference;
  readonly grip: IAutoMovieMotionJoin;
  readonly fingers: keyof typeof FINGERS;

  /** Where it leaves, and from where it is brought there, measured from that place. */
  readonly release: IAutoMovieVector3;
  readonly back: IAutoMovieVector3;
  readonly leaves: AutoMovieMotionStrike.ILaunch["leaves"];

  /** Metres of the stride. */
  readonly stride: number;

  /** Seconds that are shown. */
  readonly seconds: number;

  /** What stands there. */
  readonly boxes?: readonly IAutoMovieStagingBody[];
  readonly also: readonly IAutoMovieStagingStatement[];
}

function javelin(side: AutoMovieBodySide): IStagedCase {
  const [tip, held] = [onPart("missile", "tip"), onPart("missile", "grip")];
  // The point leaves the hand on the side of the little finger and looks up by a third of a right angle.
  const looks = (id: string, moment: string, from: string) =>
    bodyWish.wish(id, tip, bodyWish.aimed("a", ORIGIN, { x: 0, y: 0.5, z: 0.866 }), { at: at(moment), from: at(from) }, { turnX: bounded(12), turnZ: bounded(12) });
  return thrown(`missile-javelin-${side}`, side, {
    declaration: partModel("missile", AutoMovieArchetypeJavelin.part({ kind: "men", cordThickness: 0.003, diameter: 2 * SHAFT })),
    held, grip: barGrip.join(side, { on: held, radius: SHAFT + 0.003, turn: side === "left" ? 180 : 0 }), fingers: "grippedWide",
    release: { x: -0.22, y: 1.9, z: 0.72 }, back: { x: -0.1, y: -0.24, z: -0.95 }, leaves: speed(side, { x: 0, y: 10, z: 17.3 }), stride: 0.75, seconds: 2.2,
    also: [looks("the point looks ahead at the turn", "throw/turn", "throw/begin"), looks("the point looks ahead at the release", "throw/release", "throw/turn"), seen.past(tip, held, AXES.ahead, "throw/release", { least: 0.5 })],
  });
}

function stone(side: AutoMovieBodySide): IStagedCase {
  const radius: number = 0.03;
  const mark: IAutoMovieVector3 = { x: 0, y: 1.2, z: 9 };
  return thrown(`missile-stone-${side}`, side, {
    // A river stone of that weight is six centimetres thick.
    declaration: AutoMovieArchetypeProjectile.create({ kind: "stone", location: here(), id: "missile", sizes: "specimen", mass: 0.3, gravity: 2.65 }, 1),
    held: BODY, grip: inPalm(side, radius), fingers: "cupped", release: { x: -0.24, y: 1.78, z: 0.6 }, back: { x: -0.08, y: -0.1, z: -0.7 },
    leaves: { type: "place", target: worldAt(mark), arrives: 0.45 }, stride: 0.6, seconds: 2.5,
    boxes: [placeBox({ id: "mark", half: { x: 0.4, y: 0.8, z: 0.1 }, mass: null, at: { x: 0, y: 0.8, z: mark.z + radius + 0.1 } })],
    also: [metBy(["missile"], ["mark", "ground"], { type: "solid" }), seen.apart(BODY, worldAt(mark), "throw/arrival", { most: 0.05 })],
  });
}

function grenade(side: AutoMovieBodySide): IStagedCase {
  const radius: number = 0.03175;
  const place: IAutoMovieVector3 = { x: 0, y: radius, z: 9.4 };
  return thrown(`missile-grenade-${side}`, side, {
    declaration: AutoMovieArchetypeProjectile.create({ kind: "grenade", location: here(), id: "missile", fuzeRadius: 0.015 }, 1),
    held: BODY, grip: inPalm(side, radius), fingers: "cupped", release: { x: -0.24, y: 1.95, z: 0.45 }, back: { x: -0.06, y: -0.3, z: -0.75 },
    leaves: { type: "place", target: worldAt(place), arrives: 1.4 }, stride: 0.55, seconds: 3.4,
    also: [
      metBy(["missile"], ["ground"], { type: "solid" }), { ...after("top", at("throw/release"), 0.6), location: here() }, seen.moved(BODY, "throw/release", "top", { least: 0.8 }, AXES.up),
      seen.apart(BODY, worldAt(place), "throw/arrival", { most: 0.05 }),
    ],
  });
}

/** The hand goes back over the rear foot, the other foot strides ahead, and trunk and arm follow it over the front leg. */
function thrown(name: string, side: AutoMovieBodySide, { declaration, held, grip, fingers, release, back, leaves, stride, seconds, boxes = [], also }: IMissile): IStagedCase {
  const front: AutoMovieBodySide = otherOf(side);
  const own = ({ x, ...place }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: -x * outOf(side), ...place });
  /** Shares of the stride over which the hips are, metres by which they sink, and degrees by which they turn to the throwing side. */
  const over = (share: number, sinks: number, turned: number) => ({
    root: { ...setCase.hipsAt(limbs.metres({ y: -sinks, z: share * stride })), facing: outOf(side) * turned }, named: [setCase.chestAt(limbs.metres({ z: share * stride + 0.12 * (share - 0.25) }))],
  });
  const [winds, steps, leans, runsOut] = [0.7, 0.13, 0.12, 0.5] as const;
  const [first, ...others] = digitBends("a", side, "eased");
  return companyCase(name, {
    seconds, persons: [{ id: "a", moves: true }], things: () => [inHand.loose(declaration)], boxes,
    does: () => [
      propAct.shapes("fingers hold", STAGE_START, side, FINGERS[fingers], 0.2, at("throw/release")),
      AutoMovieMotionThrowing.throwObject({
        id: "throw", location: here(), from: STAGE_START, thrown: held, grips: [grip], windup: { type: "place", release: bodyWish.spot("a", own(release)), turn: limbs.metres(own(back)) },
        leaves, preparation: winds, delivery: 2 * steps + leans, finish: 0.3, bearings: [], balanced: [], root: null, named: [], free: [], guides: [],
        goes: {
          beats: [
            beat("wound", winds, { ...over(-0.1, 0.05, 40), sets: "begin" }), beat("passes", steps, { ...over(0.25, 0.08, 30), named: [footRaised(front, limbs.metres({ y: 0.07, z: stride / 2 }))] }),
            beat("plants", steps, over(0.5, 0.09, 10)), beat("gone", leans, over(0.75, 0.07, -5)), beat("runsOut", runsOut, over(0.85, 0.08, -15)),
          ],
          contacts: [
            footing(`${side}Heel`, {}, { from: "begin", to: "passes", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: null, sets: null }),
            ...FOOT_PARTS.map((part) => footing(`${front}${part}`, {}, { from: "begin", to: "wound", sets: null })),
            footing(`${front}Heel`, limbs.metres({ z: stride }), { from: "plants", to: null, sets: null }), footing(`${front}ToePads`, limbs.metres({ z: stride }), { from: "gone", to: null, sets: "plants" }),
          ],
          balanced: [{ bodies: ["a"], from: "begin", to: "wound" }, { bodies: ["a"], from: "runsOut", to: null }],
        },
        opens: { bends: [first!, ...others], arrives: 0.08 }, returns: [ballAct.hangs("a", side, 0.85 * stride)],
      }),
      seen.moved(held, "throw/turn", "throw/release", { least: limbs.metre(0.5) }, AXES.ahead), seen.apart(held, `${side}Palm`, "throw/turn", { most: 0.06 }), seen.apart(held, `${side}Palm`, "throw/finish", { least: limbs.metre(0.5) }),
      seen.past(`${side}Palm`, "head", AXES.ahead, "throw/turn", { most: 0 }), seen.moved(`${front}Heel`, STAGE_START.id, "throw/release", { least: limbs.metre(stride - 0.03), most: limbs.metre(stride + 0.03) }, AXES.ahead), ...also,
    ],
  });
}

/** The middle of a round thing in the hollow of the hand, turned anyhow. */
function inPalm(side: AutoMovieBodySide, radius: number): IAutoMovieMotionJoin {
  return { a: BODY, b: facing(shifted(onPart("a", `${side}Palm`), { y: radius })), hold: { x: ZERO, y: ZERO, z: ZERO } };
}

/** Metres per second in the axes of the thrower. */
function speed(side: AutoMovieBodySide, { x, y, z }: IAutoMovieVector3): AutoMovieMotionStrike.ILaunch["leaves"] {
  return { type: "speed", in: bodyWish.spot("a", ORIGIN), velocity: { linear: { x: outOf(side) * x, y, z } }, speedTolerance: 1 };
}

const BODY = onPart("missile", "body");

/** Metres from the middle line of the javelin to its surface. */
const SHAFT: number = 0.014;
