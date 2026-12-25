import { AutoMovieArchetypeDart, AutoMovieArchetypeTarget } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionStrike } from "../../../primitives/target/AutoMovieMotionStrike";
import { AutoMovieMotionThrowing } from "../../../templates/activity/sport/AutoMovieMotionThrowing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { outOf } from "../../../internal/whole-body/outOf";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { bounded } from "../../../internal/statement/bounded";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { propAct } from "./propAct";

/**
 * A dart is thrown at a board that hangs as high and as far away as the rules say.
 */
export function dartCases(): readonly IStagedCase[] {
  return [thrown("right"), thrown("left"), authored()];
}

/** The hand turns before the face, and the forearm swings ahead over an elbow that stays up. */
function thrown(side: AutoMovieBodySide): IStagedCase {
  const out: number = outOf(side);
  return dart(side, side, {
    windup: { type: "place", release: bodyWish.spot("a", { ...RELEASE, x: RELEASE.x * out }), turn: limbs.metres({ x: -0.02 * out, y: 0.03, z: -0.28 }) },
    shows: [
      seen.bent(`${side}LowerArm`, "throw/turn", 90, 150), seen.past(`${side}Hand`, `${side}UpperArm`, AXES.up, "throw/turn", { least: limbs.arm(0.138) }), seen.apart(`${side}Hand`, "head", "throw/turn", { most: limbs.arm(0.603) }),
      seen.moved(`${side}Hand`, "throw/turn", "throw/release", { least: limbs.arm(0.173) }, AXES.ahead), seen.bent(`${side}LowerArm`, "throw/finish", -5, 50), seen.past(`${side}Hand`, `${side}UpperArm`, AXES.up, "throw/finish", { least: 0 }),
    ],
  });
}

/** The author states the degrees of the shoulder and of the elbow. */
function authored(): IStagedCase {
  const [shoulder, elbow] = [{ body: "a", of: "rightUpperArm", axis: "x" }, { body: "a", of: "rightLowerArm", axis: "flexion" }] as const;
  return dart("authored", "right", {
    windup: { type: "joints", joints: [{ coordinate: shoulder, begins: DELIVERY, turn: 60, at: 60, share: 1 }, { coordinate: elbow, begins: DELIVERY, turn: 100, at: 30, share: 0.7 }] },
    shows: [seen.bent("rightLowerArm", "throw/turn", 95, 105), seen.bent("rightLowerArm", "throw/release", 25, 35), seen.bent("rightUpperArm", "throw/release", 55, 65, "x")],
  });
}

function dart(name: string, side: AutoMovieBodySide, { windup, shows }: { readonly windup: AutoMovieMotionStrike.ILaunch["windup"]; readonly shows: readonly IAutoMovieStagingStatement[] }): IStagedCase {
  const [first, ...others] = digitBends("a", side, "eased");
  const out: number = outOf(side);
  return companyCase(`darts-throw-${name}`, {
    seconds: 2.6, things: () => [
      inHand.loose(AutoMovieArchetypeDart.create({ location: here(), id: "dart" })),
      // The back of the board is at its origin, and its face looks at the thrower.
      placeModel({ declaration: AutoMovieArchetypeTarget.create({ location: here(), id: "board", kind: "dartboard", middle: BULL.y }), at: { x: BULL.x, y: 0, z: BULL.z + depth! + layer! }, facing: 180, fixed: true }),
    ],
    does: () => [
      // The thumb lies on one side of the dart, which looks ahead out of the hand.
      inHand.pinched("dart", { side, site: "grip", out: { x: 0, y: 0, z: -out }, fingers: AXES.up }, at("throw/release")), propAct.shapes("fingers hold", STAGE_START, side, FINGERS.pinched, 0.2, at("throw/release")),
      AutoMovieMotionThrowing.throwObject({
        id: "throw", location: here(), from: at(STAGE_START.id, 0.3), thrown: DART, grips: [], windup, leaves: { type: "place", target: worldAt({ ...BULL, z: BULL.z - LONG }), arrives: FLIGHT }, preparation: 0.6, delivery: DELIVERY, finish: 0.2,
        bearings: [], balanced: [], root: null, named: [], free: [], goes: null, guides: [], opens: { bends: [first!, ...others], arrives: 0.08 }, returns: [ballAct.hangs("a", side, 0)],
      }),
      bodyWish.wish("the dart looks ahead at the turn", DART, bodyWish.spot("a", ORIGIN), { at: at("throw/turn"), from: at(STAGE_START.id, 0.3) }, LEVEL), bodyWish.wish("the dart looks ahead at the release", DART, bodyWish.spot("a", ORIGIN), { at: at("throw/release"), from: at("throw/turn") }, LEVEL),
      // It sticks in the board near its middle.
      metBy(["dart"], ["board"], { type: "stick" }), seen.apart(DART, worldAt({ ...BULL, z: BULL.z - LONG }), "throw/arrival", { most: 0.04 }), seen.apart(DART, `${side}Palm`, "throw/finish", { least: limbs.metre(0.3) }), ...shows,
    ],
  });
}

/** The middle of the barrel. The point lies along its `+Z`. */
const DART = shifted(onPart("dart", "grip"), undefined, turnedBy("y", 90));

const { depth, layer } = AutoMovieArchetypeTarget.REFERENCE.dartboard;

/** The middle of the board, and that of the barrel as it leaves the right hand. */
const BULL: IAutoMovieVector3 = { x: 0, y: 1.73, z: 2.37 };
const RELEASE: IAutoMovieVector3 = { x: 0.16, y: 1.6, z: 0.42 };

/** Metres from the middle of the barrel to the point, and seconds of the flight and of the throw. */
const LONG: number = AutoMovieArchetypeDart.REFERENCE.pointLength + AutoMovieArchetypeDart.REFERENCE.barrelLength / 2;
const FLIGHT: number = 0.4;
const DELIVERY: number = 0.15;

const SOME = bounded(20);
const LEVEL: IAutoMovieDirections = { turnX: SOME, turnY: SOME, turnZ: OPEN };
