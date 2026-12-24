import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureTouch as Touch } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTouch";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingRests,
} from "./actingCase";

/** The asked hand is on the asked place of the head, the neck or the wrist, and strokes it as often as asked. */
export function gestureTouchFeatures(): readonly IMotionFeatureCase[] {
  return [...hushing(), listening(), listeningTo(), watch(), dial(), ...kisses(), chin(), temples(), ...neck()];
}

function hushing(): readonly IMotionFeatureCase[] {
  const { glanceDegrees } = Touch.SHUSHES.conspiratorial;
  return ([["gentle", "right"], ["urgent", "left"], ["conspiratorial", "right"]] as const).map(([manner, side]) => {
    const glance = (share: number, degrees: number): IMotionFeaturePromise => ({
      type: "bend", bone: "head", axis: "twist", since: actingEvent("stroke"), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
      during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share }] },
    });
    return actingCase(`gesture-shush-${manner}`, Touch.shush({ ...Touch.SHUSHES[manner], side, approach: 0.4 }), [
      actingMeets(sided("indexPad", side), "mouth", STANDS),
      // The finger stands upright on the lips.
      actingPast(sided("indexTip", side), "above", sided("indexPad", side), STANDS, { minimum: 0.035, per: HAND_BREADTHS }),
      actingPast("mouth", "above", sided("wrist", side), actingAt("stroke"), { minimum: 0.6, per: HAND_BREADTHS }),
      ...facePromises(Touch.SHUSHES[manner].body.face, STANDS),
      ...(manner === "conspiratorial" ? [glance(1 / 4, glanceDegrees), glance(3 / 4, -glanceDegrees)] : []),
      still(side),
    ]);
  });
}

function listening(): IMotionFeatureCase {
  return actingCase("gesture-ear-cup", Touch.earCup({ ...Touch.EAR_CUP, side: "right", approach: 0.5 }), [
    actingApart("palmRight", "earRight", STANDS, { maximum: 1.1, per: HAND_BREADTHS }),
    actingPast("palmRight", "right", "earRight", actingAt("stroke")),
    // Turned to the left, the right ear is in front.
    actingBends("head", "twist", "stroke", Touch.EAR_CUP.turnDegrees),
    actingPast("earRight", "ahead", "earLeft", STANDS, { minimum: 0.45, per: HAND_BREADTHS }), still("right"),
  ]);
}

/** With somebody to hear, the eyes stay on them while the head turns away over the author's own bow. */
function listeningTo(): IMotionFeatureCase {
  const speaker = { x: 0, y: 1.6, z: 2 } as const;
  return actingCase("gesture-ear-cup-source", Touch.earCup({
    ...Touch.EAR_CUP, side: "left", approach: 0.5,
    source: { type: "world", transform: { position: speaker, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    body: { ...Touch.EAR_CUP.body, angles: { head: [8, 0, 0] } },
  }), [
    actingBends("head", "flexion", "stroke", 8),
    actingBends("head", "twist", "stroke", -Touch.EAR_CUP.turnDegrees),
    { type: "aim", bone: "leftEye", at: { type: "world", point: speaker }, during: actingAt("stroke"), maximum: ANGLE },
    { type: "aim", bone: "rightEye", at: { type: "world", point: speaker }, during: actingAt("stroke"), maximum: ANGLE },
  ]);
}

/** The finger taps on the dial the author names instead of the back of the wrist, held up at the author's place. */
function dial(): IMotionFeatureCase {
  return actingCase("gesture-watch-tap-dial", Touch.watchTap({
    ...Touch.WATCH_TAP, wrist: "right", approach: 0.5, dial: { type: "site", site: "handBackRight" },
    at: { from: { side: "shoulder" }, out: -0.5, up: 0.2, ahead: 0.9 },
  }), [
    actingPast("palmRight", "above", "shoulderRight", actingAt("tap1"), { minimum: 0.35, per: HAND_BREADTHS }),
    actingMeets("indexTipLeft", "handBackRight", actingAt("tap1", "tap2")),
    actingApart("indexTipLeft", "handBackRight", actingAt("stroke"), { minimum: 0.25, maximum: 0.4, per: HAND_BREADTHS }),
  ]);
}

function watch(): IMotionFeatureCase {
  return actingCase("gesture-watch-tap", Touch.watchTap({ ...Touch.WATCH_TAP, wrist: "left", approach: 0.5 }), [
    actingOrder("stroke", "tap1", "tap2", "strokeEnd", "strokeLeave"),
    ...["tap1", "tap2"].map((tap) => actingApart("indexTipRight", "wristLeft", actingAt(tap), { maximum: 0.55, per: HAND_BREADTHS })),
    {
      type: "travel", point: { type: "region", region: "indexTipRight" }, from: actingEvent("stroke"), to: actingEvent("tap1"),
      minimum: Touch.WATCH_TAP.liftMetres - SITE, maximum: Touch.WATCH_TAP.liftMetres + SITE,
    },
    // The back of the wrist is turned up to be read.
    actingPast("handBackLeft", "above", "palmLeft", actingAt("tap1"), { minimum: 0.06, per: HAND_BREADTHS }),
  ]);
}

function kisses(): readonly IMotionFeatureCase[] {
  return [kiss(), actingCase("gesture-chefs-kiss-high", Touch.chefsKiss({
    ...Touch.CHEFS_KISS, side: "left", approach: 0.4, to: { out: 0.6, up: 1 },
  }), [
    actingMeets("indexTipLeft", "mouth", actingDuring("open", "openLeave")),
    // The author throws the hand open over the head.
    actingPast("palmLeft", "above", "crown", actingAt("stroke"), { minimum: 0.25, per: HAND_BREADTHS }),
    actingPast("palmLeft", "ahead", "handBackLeft", actingAt("stroke"), { minimum: 0.06, per: HAND_BREADTHS }),
  ])];
}

function kiss(): IMotionFeatureCase {
  return actingCase("gesture-chefs-kiss", Touch.chefsKiss({ ...Touch.CHEFS_KISS, side: "right", approach: 0.4 }), [
    actingOrder("open", "openLeave", "stroke", "strokeLeave"),
    actingMeets("indexTipRight", "mouth", actingDuring("open", "openLeave")),
    actingApart("thumbTipRight", "indexTipRight", actingAt("open"), { maximum: 0.3, per: HAND_BREADTHS }),
    actingMoves("palmRight", "openLeave", "stroke", { minimum: 0.8, per: HANDS }),
    ...digitPromises("right", "count5", actingAt("stroke")),
    ...facePromises(Touch.CHEFS_KISS.kissing, actingDuring("open", "openLeave")),
    ...facePromises(Touch.CHEFS_KISS.delighted, STANDS), actingRests("mouthPucker", "stroke"),
    actingBends("head", "flexion", "stroke", -Touch.CHEFS_KISS.liftDegrees), still("right", "open"),
  ]);
}

function chin(): IMotionFeatureCase {
  return actingCase("gesture-chin-stroke", Touch.chinStroke({ ...Touch.CHIN_STROKE, side: "left", approach: 0.5 }), [
    actingOrder("stroke", "strokeEnd"),
    actingMeets("indexPadLeft", "jawLeft", actingAt("stroke", "strokeEnd")),
    actingMeets("indexPadLeft", "chin", half(Touch.CHIN_STROKE.repeat.count)),
    ...facePromises(Touch.CHIN_STROKE.body.face, actingAt("stroke", "strokeEnd")), still("left"),
  ]);
}

function temples(): IMotionFeatureCase {
  const { radius, repeat } = Touch.TEMPLE_RUB;
  return actingCase("gesture-temple-rub", Touch.templeRub({ ...Touch.TEMPLE_RUB, sides: ["left", "right"], approach: 0.5 }), [
    actingOrder("stroke", "strokeEnd"),
    ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
      // The pads go round the temple and never leave its neighbourhood.
      actingApart(sided("middlePad", side), sided("temple", side), actingDuring("stroke", "strokeEnd"), { maximum: 2 * radius + SITE }),
      {
        type: "travel", point: { type: "region", region: sided("middlePad", side) }, from: actingEvent("stroke"),
        to: { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count) },
        minimum: 2 * radius - SITE, maximum: 2 * radius + SITE,
      },
    ]),
    ...facePromises(Touch.TEMPLE_RUB.body.face, actingAt("stroke", "strokeEnd")),
  ]);
}

function neck(): readonly IMotionFeatureCase[] {
  return ([["awkward", "right"], ["stress", "left"]] as const).map(([manner, side]) => {
    const { repeat, squeeze } = Touch.NECK_RUBS[manner];
    return actingCase(`gesture-neck-rub-${manner}`, Touch.neckRub({ ...Touch.NECK_RUBS[manner], side, approach: 0.6 }), [
      actingOrder("stroke", "strokeEnd"),
      actingMeets(sided("palm", side), "nape", actingAt("stroke", "strokeEnd")),
      actingMeets(sided("palm", side), sided("neck", side), half(repeat.count)),
      {
        type: "bend", bone: `${side}MiddleProximal`, axis: "flexion", since: actingEvent("stroke"), during: half(repeat.count),
        minimum: squeeze[0] - ANGLE, maximum: squeeze[0] + ANGLE,
      },
      still(side),
    ]);
  });
}

/** Half way through the first of so many strokes, at its far end. */
function half(count: number): IMotionFeatureCase.IAt {
  return {
    type: "at",
    instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * count) }],
  };
}

function still(side: AutoMovieHumanSide, event: string = "stroke"): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", event, { maximum: 0.65, per: HAND_BREADTHS });
}

const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** While the hand is in its place. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
