import { AutoMovieArchetypeHammerThrow } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionThrowing } from "../../../templates/activity/sport/AutoMovieMotionThrowing";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { propAct } from "./propAct";
import { stanceWay } from "./stanceWay";
import { secondsOf } from "./secondsOf";

/**
 * Turns of a hammer thrower toward the pivot foot, which turns on its heel and then on its ball
 * while the other foot is in the air. With a hammer, both hands let it go after the last turn.
 *
 * All degrees, metres and seconds are chosen.
 */
export function hammerCases(): readonly IStagedCase[] {
  return [turns("sport-hammer-turn", "left", 2), turns("sport-hammer-turn-right", "right", 1), turns("sport-hammer-throw", "left", 3, true)];
}

function turns(name: string, pivot: AutoMovieBodySide, count: number, throws: boolean = false): IStagedCase {
  const free: AutoMovieBodySide = otherOf(pivot);
  const way: number = outOf(pivot);
  const each: readonly number[] = Array.from({ length: count }, (_, index) => index + 1);
  /** Metres that the feet have gone after some turns: what the heel and then the ball leave behind. */
  const gone = (turned: number) => ({ x: 0.08 * way * turned, z: -0.38 * turned });
  const feet = (turned: number) => ({ x: limbs.inLegs(gone(turned).x), z: limbs.inLegs(gone(turned).z) });
  const begins = (n: number): string => (n === 1 ? "heel1" : `turn${n - 1}`);
  const hips = (turned: number, degrees: number, over: number): IAutoMovieMotionPlacing => {
    const { x, z } = gone(turned);
    return { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: limbs.metres({ x: x + over * way, y: SINKS, z }), facing: halved(degrees * way), spread: { distance: 0.06, angle: 15 } };
  };
  // Long arms before the breastbone, unless the hammer draws them.
  const arms: readonly IAutoMovieMotionPlacing[] = throws ? [] : SIDES.map((side) => ({
    frame: onPart("a", `${side}Palm`), in: onPart("a", "chest"), place: limbs.arms({ x: 0.069 * outOf(side), y: 0.138, z: 0.897 }), spread: { distance: 0.04, angle: 60 },
  }));
  const passing: IAutoMovieMotionPlacing = { frame: onPart("a", `${free}Sole`), in: onPart("a"), place: limbs.legs({ x: -0.108 * way, y: -0.645, z: -0.054 }), spread: { distance: 0.08, angle: 50 } };
  const rounds = each.flatMap((n) => {
    const quicker: number = AutoMovieGeometryMath.pow(0.88, n - 1);
    const step = (id: string, seconds: number, share: number, degrees: number, up: boolean) =>
      beat(`${id}${n}`, seconds * quicker, { root: hips(n - 1 + share, degrees, up ? 0.06 : 0), named: up ? [passing, ...arms] : arms });
    return [step("round", 0.2, 0.1, 95, true), step("ball", 0.18, 0.3, 190, true), step("passes", 0.19, 0.65, 275, true), step("plant", 0.19, 0.95, 340, false), step("turn", 0.16, 1, 360, false)];
  });
  const after3 = throws
    ? [beat("release", 0.12, { root: hips(count, 430, 0) }), beat("followed", 0.4, { root: hips(count, 400, 0) }), beat("recovers", 0.7, { root: { ...hips(count, 360, 0), place: limbs.metres({ ...gone(count), y: -0.03 }) } })]
    : [beat("recovers", 0.68, { root: { ...hips(count, 360, 0), place: limbs.metres({ ...gone(count), y: -0.03 }) } })];
  const finish: string = `set/turn${count}`;
  // The trunk winds against the way first.
  const [first, ...others] = [beat("still", 0.3), beat("heel1", 0.62, { root: hips(0, -20, 0.02), named: arms, sets: "still" }), ...rounds, ...after3];
  return companyCase(name, {
    seconds: secondsOf([first!, ...others]) + 0.3, persons: [{ id: "a", moves: true, ...(throws ? { values: SIDES.map((side) => ({ of: `${side}UpperArm`, axis: "x", value: 75 })) } : {}) }],
    things: () => (throws ? [inHand.loose(partModel("hammer", AutoMovieArchetypeHammerThrow.part({ kind: "men", handleDiameter: 2 * HANDLE, handleWidth: 0.11, wireDiameter: 0.003 })))] : []),
    does: () => [
      AutoMovieMotionPassage.course({
        id: "set", location: here(), from: STAGE_START,
        beats: [first!, ...others],
        contacts: [
          ...SIDES.map((side) => stanceWay.placed(side, {}, { from: "begin", to: "heel1", sets: null })),
          ...each.flatMap((n) => [
            stanceWay.stays(`${pivot}Heel`, { from: begins(n), to: `ball${n}`, sets: null }, true), stanceWay.stays(`${pivot}ToePads`, { from: `ball${n}`, to: `plant${n}`, sets: null }, true),
            ...SIDES.map((side) => stanceWay.placed(side, feet(n), { from: `plant${n}`, to: n === count ? null : `turn${n}`, sets: null }, limbs.legOf("a"))),
          ]),
        ],
        balanced: [{ bodies: ["a"], from: "begin", to: "still" }, { bodies: ["a"], from: "recovers", to: null }],
      }),
      ...(throws ? released(count) : []),
      bodySeen.moved(`${pivot}Heel`, "set/heel1", "set/ball1", { most: limbs.leg(0.032) }), bodySeen.moved(`${pivot}ToePads`, "set/ball1", "set/plant1", { most: limbs.leg(0.032) }),
      // A quarter turn in, the left shoulder is where the way takes it.
      bodySeen.past("leftUpperArm", "rightUpperArm", AXES.ahead, "set/round1", way === 1 ? { most: limbs.metre(-0.25) } : { least: limbs.metre(0.25) }), bodySeen.past(`${free}Sole`, GROUND_TOP, AXES.up, "set/round1", { least: limbs.leg(0.054) }),
      ...each.map((n) => bodySeen.past("leftSole", "rightSole", AXES.left, `set/turn${n}`, { least: limbs.leg(0.13), most: limbs.leg(0.322) })),
      // The thrower crosses the circle backward.
      bodySeen.moved(`${pivot}Heel`, "set/heel1", finish, { least: limbs.metre(-0.5 * count), most: limbs.metre(-0.25 * count) }, AXES.ahead),
    ],
  });
}

/** Both hands have the hammer until they let it go behind the thrower, whose left side then looks there. */
function released(count: number): readonly IAutoMovieStagingStatement[] {
  const [head, handle] = [onPart("hammer", "tip"), onPart("hammer", "grip")];
  const release: IAutoMovieVector3 = { x: 0.24 + REACH, y: 1.6, z: -0.38 * count };
  const [begins, gone] = [at(`set/ball${count}`), at("set/release")];
  const [bend, ...bends] = SIDES.flatMap((side) => digitBends("a", side, "eased"));
  return [
    inHand.round("left", "hammer", "grip", HANDLE, {}, begins),
    propAct.joins("right over left", STAGE_START, { a: onPart("a", "leftHandBack"), b: facing(onPart("a", "rightPalm")), hold: propAct.nearly(40) }, gone), ...SIDES.map((side) => propAct.shapes(`${side} closes`, STAGE_START, side, FINGERS.gripped, 0.2, gone)),
    AutoMovieMotionThrowing.throwObject({
      id: "throw", location: here(), from: begins, thrown: head, grips: [barGrip.join("left", { on: handle, radius: HANDLE })],
      windup: { type: "place", release: bodyWish.spot("a", release), turn: { x: -1.34 * REACH, y: -0.9, z: 0.94 * REACH } },
      leaves: { type: "speed", in: bodyWish.spot("a", release), velocity: { linear: { x: 0, y: 9, z: -11 } }, speedTolerance: 1 },
      preparation: at(`set/passes${count}`), delivery: gone, finish: 0.35, bearings: [], balanced: [], root: null, named: [], free: [], goes: null, guides: [], opens: { bends: [bend!, ...bends], arrives: 0.1 }, returns: [],
    }),
    { ...after("soon", at("throw/release"), 0.1), location: here() },
    bodySeen.moved(head, "throw/release", "soon", { least: 0.4 }), bodySeen.moved(head, "throw/release", "soon", { least: 0 }, AXES.up),
  ];
}

/** The same direction between minus and plus half a turn. */
function halved(degrees: number): number {
  return degrees - 360 * Math.round(degrees / 360);
}

const SINKS: number = -0.16;

/** Metres from the middle line of the handle to its surface, and from the thrower to the head of the hammer. */
const HANDLE: number = 0.006;
const REACH: number = 1.6;
