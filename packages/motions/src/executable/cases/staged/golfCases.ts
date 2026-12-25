import { AutoMovieArchetypeGolfClub, AutoMovieArchetypeGolfTee } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { v } from "../../../internal/statement/v";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { hitAct } from "./hitAct";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { propAct } from "./propAct";
import { strideWay } from "./strideWay";

/**
 * A right-handed golfer drives and putts to the left, and stands ready to do so. Both hands keep
 * the club from the first second on, and the ball waits on its tee or on the grass.
 *
 * All lengths and seconds are chosen for hips that stand 0.93 m high, and grow with whoever plays.
 * There the feet are 0.44 m apart, and the club swings in a plane that leans by 37 degrees, about a
 * middle that is 0.13 m to the left of where the player stood.
 */
export function golfCases(): readonly IStagedCase[] {
  return [drive(), putt(), address()];
}

/** The club goes back over the right shoulder, comes down through the ball and ends over the left shoulder. */
function drive(): IStagedCase {
  return companyCase("sport-golf-drive", {
    seconds: 4.6, persons: [{ id: "a", moves: true }],
    things: () => [clubOf("driver"), ballAct.ball("golf"), placeModel({ declaration: AutoMovieArchetypeGolfTee.create({ location: here(), id: "tee", height: TEE, density: 600 }, 1), at: v(BALL.x, 0, BALL.z), fixed: true })],
    does: () => [
      ...stands(BALL),
      ...hitAct.hits({
        from: at("goes/over"), end: FACE, striker: { bodies: ["club"] }, struck: GOLF, meets: BALL, toward: v(0.976, 0.214, 0), normal: v(1, 0, 0), back: v(-0.82, 1.94, -0.28), through: v(1.07, 1.94, -0.28),
        stands: { part: GRIP, turns: [held(v(-0.87, -0.4, 0.3), v(-0.5, 0.69, -0.52)), held(v(1, 0, 0), v(0, -0.8, 0.6)), held(v(-0.87, 0.4, -0.3), v(0.5, 0.69, -0.52))] },
        chest: [-75, 15, 75], leaves: 59, preparation: 0.75, delivery: 0.24, finish: 0.4,
      }),
      // The trunk stays bent over the ball while it turns.
      bodyWish.goes("the trunk is bent", "a", "chest", { at: at("hit/contact"), from: at("hit/turn") }, { z: 0.1 }), bodyWish.goes("the hips are behind", "a", undefined, { at: at("hit/contact"), from: at("hit/turn") }, { z: -0.13 }),
      seen.past(FACE, "crown", AXES.up, "hit/turn", { least: limbs.metre(0.1) }), seen.past(FACE, "crown", AXES.up, "hit/finish", { least: limbs.metre(0.1) }), seen.past(FACE, "sternum", AXES.left, "hit/turn", { most: limbs.metre(-0.5) }), seen.past(FACE, "sternum", AXES.left, "hit/finish", { least: limbs.metre(0.5) }),
      seen.past("crown", "hips", AXES.ahead, "hit/contact", { least: limbs.leg(0.216) }), ...onGrass(), metBy(["club"], ["tee"], { type: "pass" }), metBy(["ball"], ["tee"], { type: "solid" }),
    ],
  });
}

/** The arms swing the putter like a pendulum, and the ball rolls away. */
function putt(): IStagedCase {
  const ball: bodyWish.IPlace = { ...v(0.16, ballAct.RADIUS.golf, 0.4), by: "scene" };
  return companyCase("sport-golf-putt", {
    seconds: 3.8, persons: [{ id: "a", moves: true }], things: () => [clubOf("putter"), ballAct.ball("golf")],
    does: () => [
      ...stands(ball, { butt: v(0, 0.995, -0.1), hips: -0.15, chest: 0.12 }),
      ...hitAct.hits({
        from: at("goes/over"), end: FACE, striker: { bodies: ["club"] }, struck: GOLF, meets: ball, toward: v(1, 0, 0), back: v(-0.12, 0.07, 0.4), through: v(0.4, 0.07, 0.4),
        stands: { part: GRIP, turns: [held(v(0.93, -0.35, 0), v(-0.35, -0.93, 0.1)), held(v(1, 0, 0), v(0, -0.995, 0.1)), held(v(0.93, 0.35, 0), v(0.35, -0.93, 0.1))] },
        chest: [-8, 0, 8], leaves: 1.4, preparation: 0.5, delivery: 0.32, finish: 0.35,
      }),
      seen.moved(FACE, "hit/turn", "hit/contact", { least: limbs.metre(0.1), most: limbs.metre(0.4) }), seen.past(FACE, onPart("ground", "top"), AXES.up, ["hit/turn", "hit/finish"], { most: 0.2 }), seen.past("crown", "hips", AXES.ahead, "hit/contact", { least: limbs.leg(0.269) }), ...onGrass(),
    ],
  });
}

/** He stands behind the ball, and the head of the club goes back from it twice and returns. */
function address(): IStagedCase {
  const behind: bodyWish.IPlace = { ...v(0.13, 0.05, 0.83), by: "scene" };
  const [back, there] = [[bodyWish.spot("a", { ...v(-0.03, 0.14, 0.8), by: "scene" }), 0.25], [bodyWish.spot("a", behind), 0.25]] as const;
  return companyCase("sport-racket-golfAddress", {
    seconds: 3.6, persons: [{ id: "a", moves: true }], things: () => [clubOf("driver")],
    does: () => [
      ...stands({ ...BALL, x: behind.x + ballAct.RADIUS.golf }), propAct.leads("waggles", at("goes/over"), FACE, [back, there, back, there], propAct.ANYHOW),
      ...["goes/over", "waggles/arrival1", "waggles/arrival3"].map((when) => seen.apart(FACE, bodyWish.spot("a", behind), when, { most: 0.05 })), ...["waggles/arrival0", "waggles/arrival2"].map((when) => seen.moved(FACE, "goes/over", when, { most: limbs.metre(-0.1) }, AXES.left)),
      // The hands hang under the shoulders of a trunk that leans by 25 to 45 degrees.
      seen.leans("hips", "neck", AXES.up, "goes/over", { least: 25, most: 45 }), ...SIDES.map((side) => seen.past(`${side}Hand`, `${side}UpperArm`, AXES.ahead, "goes/over", { least: limbs.arm(-0.172), most: limbs.arm(0.258) })),
      seen.past("leftSole", "rightSole", AXES.left, "goes/plants", { least: limbs.leg(0.441), most: limbs.leg(0.505) }), ...onGrass(),
    ],
  });
}

/** The left foot steps aside, both hands close on the club, and its face comes behind the ball. */
function stands(ball: bodyWish.IPlace, { butt = v(0, 0.8, -0.6), hips = -0.13, chest = 0.1 }: { readonly butt?: IAutoMovieVector3; readonly hips?: number; readonly chest?: number } = {}): readonly IAutoMovieStagingStatement[] {
  const [when, there]: readonly [IAutoMovieInstantReference, IAutoMovieInstantReference] = [at("goes/plants"), at("goes/over")];
  const span = { at: there, from: when };
  const behind: bodyWish.IPlace = { ...ball, x: ball.x - ballAct.RADIUS.golf - 0.02, y: ball.y + 0.02 };
  return [
    strideWay({ side: "left", to: limbs.metres({ x: 0.26 }), loads: 0.35, swings: 0.35, bears: 0.6, sinks: 0.05, share: 0.5 }), inHand.round("right", "club", "primaryGrip", HANDLE, { turn: 180 }),
    ...propAct.steadies("left hand closes", "left", STAGE_START, barGrip.join("left", { on: onPart("club", "supportGrip"), radius: HANDLE }), 0.4, null),
    bodyWish.wish("the club lies behind the ball", FACE, bodyWish.spot("a", behind), span, PLACE), bodyWish.wish("the shaft leans to the hands", GRIP, bodyWish.spot("a", behind, held(v(1, 0, 0), v(-butt.x, -butt.y, -butt.z))), span, NEARLY),
    bodyWish.goes("the hips go back", "a", undefined, span, { z: hips }), bodyWish.goes("the chest leans ahead", "a", "chest", span, { z: chest }),
  ];
}

/** How the grip stands when the face looks one way and the shaft runs down another one. Its `+X` runs to the butt. */
function held(face: IAutoMovieVector3, shaft: IAutoMovieVector3) {
  return hitAct.gripTurn(face, v(-shaft.x, -shaft.y, -shaft.z));
}

function clubOf(kind: "driver" | "putter"): IPlacedModel {
  const sizes = { location: here(), id: "club", shaftDiameter: 0.013, gripLength: 0.2667, gripDiameter: 2 * HANDLE } as const;
  return inHand.placed(placeModel({
    declaration: kind === "driver"
      ? AutoMovieArchetypeGolfClub.create({ ...sizes, kind, headDensity: 2, length: 1.12, mass: 0.29, headHeight: 0.06, headWidth: 0.11, headDepth: 0.1 }, 1)
      : AutoMovieArchetypeGolfClub.create({ ...sizes, kind, headDensity: 4.6, length: 0.86, mass: 0.5, headHeight: 0.03, headWidth: 0.1, headDepth: 0.025 }, 1),
    at: v(0, 0, 0),
  }));
}

/** The sole of the club may brush the grass, and the ball bounces on it. */
function onGrass(): readonly IAutoMovieStagingStatement[] {
  return [metBy(["club"], ["ground"], { type: "pass" }), metBy(["ball"], ["ground"], { type: "solid" })];
}

const [FACE, GRIP] = [onPart("club", "face"), onPart("club", "primaryGrip")];
const GOLF: hitAct.IStruck = { body: "ball", frame: onPart("ball", "grip"), radius: ballAct.RADIUS.golf };

/** Metres from the middle line of the grip to the palms, and from the turf to the seat of the tee. */
const HANDLE: number = 0.012;
const TEE: number = 0.0214;

/** The middle of the ball on its tee. */
const BALL: bodyWish.IPlace = { ...v(0.2, TEE + ballAct.RADIUS.golf, 0.82), by: "scene" };

const SOME = bounded(12);
const PLACE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO };
const NEARLY: IAutoMovieDirections = { turnX: SOME, turnY: SOME, turnZ: SOME };
