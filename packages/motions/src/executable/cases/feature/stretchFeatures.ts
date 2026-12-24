import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, AutoMovieHumanSide, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanStretching as Stretching } from "../../../templates/activity/exercise/AutoMovieMotionHumanStretching";
import { actingAt, actingDuring, actingEvent, actingMeets, actingOrder, actingPast } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, region, UP, workCase } from "./workCase";

/**
 * A standing stretch reaches its depth, holds it, then lets go and stands, and
 * each pose shows what it is: the neck bends to its side, the crossing arm goes
 * across the chest under the other palm, the overhead side bend lifts the hands,
 * the calf stretch plants a straight leg behind, the quadriceps stretch draws the
 * foot to the hand on one leg, and the triangle leans over two straight legs.
 */
export function stretchFeatures(): readonly IMotionFeatureCase[] {
  return [neckSide(), overheadSide(), crossBody(), calf(), quadriceps(), triangle()];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const ANGLE: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
const HELD = actingDuring("posed", "posedLeave");
const HOLD = { holdSeconds: 3 } as const;

function stretch(
  kind: string, play: IAutoMovieMotionHumanPlay, held: readonly [from: string, to: string], promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return workCase({
    name: `stretch-${kind}`, play,
    promises: [
      actingOrder("start", ...held),
      { type: "last", from: actingEvent(held[0]), to: actingEvent(held[1]), minimum: 3 },
      ...promises,
      { type: "end", base: "standing" },
    ],
  });
}

/** The joint has left its place at the depth of the stretch. */
function moved(bone: "head" | "rightHand" | "leftHand" | "hips", measure: "floor" | "height", reached: string): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "joint", bone }, from: actingEvent("start"), to: actingEvent(reached), measure,
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

function bent(bone: AutoMovieHumanoidBone, minimum: number, maximum: number): IMotionFeaturePromise {
  return { type: "bend", bone, axis: "flexion", during: HELD, minimum: minimum - ANGLE, maximum: maximum + ANGLE };
}

function foot(side: AutoMovieHumanSide, open: boolean, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return { type: "contact", part: `${side}Foot`, open, during };
}

function neckSide(): IMotionFeatureCase {
  return stretch("neckSide", Stretching.stretch({
    kind: "neckSide", side: "right", share: 0.6, enter: 0.6, hold: 3, release: 0.6,
  }), ["reachEnd", "release"], [moved("head", "floor", "reachEnd")]);
}

function overheadSide(): IMotionFeatureCase {
  return stretch("overheadSide", Stretching.stretch({
    kind: "overheadSide", side: "right", share: 0.5, shoulder: 165, elbow: 10, enter: 0.8, hold: 3, release: 0.8,
  }), ["reachEnd", "release"], [moved("rightHand", "height", "reachEnd"), moved("leftHand", "height", "reachEnd")]);
}

function crossBody(): IMotionFeatureCase {
  return stretch("crossBody", Stretching.crossBodyStretch({
    ...Stretching.STANDING.crossBody, ...HOLD, side: "right", enter: 0.9, release: 0.8,
  }), ["posed", "posedLeave"], [
    moved("rightHand", "floor", "posed"), actingMeets("palmLeft", "elbowRight", HELD),
    // Beyond the other shoulder.
    actingPast("palmRight", "left", "shoulderLeft", HELD),
  ]);
}

/** The foot leaves the floor, lands along the facing and is back where it was. */
function stepped(side: AutoMovieHumanSide, along: 1 | -1): readonly IMotionFeaturePromise[] {
  const sole = region(sided("sole", side));
  return [
    actingOrder("stepping", "stepped", "posed", "posedLeave", "stepBack", "closed"),
    foot(side, false, actingDuring("stepping", "stepped")), ...SIDES.map((each) => foot(each, true, actingAt("posed"))),
    {
      type: "travel", point: sole, from: actingEvent("start"), to: actingEvent("stepped"),
      along: { ...AHEAD, z: along }, minimum: 0.4,
    },
    {
      type: "travel", point: sole, from: actingEvent("start"), to: actingEvent("closed"),
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
  ];
}

function calf(): IMotionFeatureCase {
  const { calf: size } = Stretching.STANDING;
  return stretch("calf", Stretching.calfStretch({
    ...size, ...HOLD, side: "right", pace: { step: 0.8, sink: 1, rise: 1 },
  }), ["posed", "posedLeave"], [
    ...stepped("right", -1), moved("hips", "floor", "posed"),
    bent("rightLowerLeg", 0, 0), bent("leftLowerLeg", size.kneeDegrees, size.kneeDegrees),
  ]);
}

function quadriceps(): IMotionFeatureCase {
  return stretch("quadriceps", Stretching.quadricepsStretch({
    ...Stretching.STANDING.quadriceps, ...HOLD, side: "right", pace: { shift: 0.6, raise: 1.1, lower: 1, settle: 0.5 },
  }), ["posed", "posedLeave"], [
    actingOrder("lifted", "posed", "posedLeave", "landed"),
    // The knee bends to at least 130 degrees, the heel to the hand.
    bent("rightLowerLeg", 130, 180), foot("left", true, actingDuring("start", "end")), foot("right", false, HELD),
    actingMeets("palmRight", "footTopRight", HELD),
  ]);
}

function triangle(): IMotionFeatureCase {
  return stretch("triangle", Stretching.trianglePose({
    ...Stretching.STANDING.triangle, ...HOLD, side: "right", pace: { step: 0.9, sink: 1.2, rise: 1.2 },
  }), ["posed", "posedLeave"], [
    ...stepped("right", 1), bent("rightLowerLeg", 0, 0), bent("leftLowerLeg", 0, 0),
    // The trunk lies over the front leg with one hand high over the other.
    actingPast("shoulderRight", "ahead", "shoulderLeft", HELD, 0.1),
    { type: "past", point: region("palmLeft"), of: region("palmRight"), along: UP, during: HELD, minimum: 0.5 },
  ]);
}
