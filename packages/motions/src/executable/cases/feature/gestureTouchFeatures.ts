import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureTouch as Touch } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingShows,
} from "./actingCase";

/** The asked hand is on the asked place of the head, the neck or the wrist, and strokes it as often as asked. */
export function gestureTouchFeatures(): readonly IMotionFeatureCase[] {
  return [...hushing(), listening(), listeningTo(), watch(), dial(), ...kisses(), chin(), temples(), ...neck()];
}

function hushing(): readonly IMotionFeatureCase[] {
  return ([["gentle", "right"], ["urgent", "left"], ["conspiratorial", "right"]] as const).map(([manner, side]) => {
    const glance = (share: number, degrees: number): IMotionFeaturePromise => ({
      type: "bend", bone: "head", axis: "twist", since: actingEvent("stroke"), minimum: degrees - 1, maximum: degrees + 1,
      during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeLeave"), share }] },
    });
    return actingCase(`gesture-shush-${manner}`, Touch.shush({ ...Touch.SHUSHES[manner], side, approach: 0.4 }), [
      actingMeets(sided("indexPad", side), "mouth", STANDS),
      // The finger stands upright on the lips.
      actingPast(sided("indexTip", side), "above", sided("indexPad", side), STANDS, 0.003),
      actingPast("mouth", "above", sided("wrist", side), actingAt("stroke"), 0.05),
      actingShows("mouthPucker", "stroke", 0.4),
      ...(manner === "urgent" ? [actingShows("eyeWideLeft", "stroke", 0.4)] : []),
      ...(manner === "conspiratorial" ? [glance(1 / 4, 18), glance(3 / 4, -18)] : []),
      still(side),
    ]);
  });
}

function listening(): IMotionFeatureCase {
  return actingCase("gesture-ear-cup", Touch.earCup({ ...Touch.EAR_CUP, side: "right", approach: 0.5 }), [
    actingApart("palmRight", "earRight", STANDS, { maximum: 0.1 }),
    actingPast("palmRight", "right", "earRight", actingAt("stroke")),
    // Turned to the left, the right ear is in front.
    actingBends("head", "twist", "stroke", Touch.EAR_CUP.turnDegrees),
    actingPast("earRight", "ahead", "earLeft", STANDS, 0.04), still("right"),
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
    { type: "aim", bone: "leftEye", at: { type: "world", point: speaker }, during: actingAt("stroke"), maximum: 3 },
    { type: "aim", bone: "rightEye", at: { type: "world", point: speaker }, during: actingAt("stroke"), maximum: 3 },
  ]);
}

/** The finger taps on the dial the author names instead of the back of the wrist, held up at the author's place. */
function dial(): IMotionFeatureCase {
  return actingCase("gesture-watch-tap-dial", Touch.watchTap({
    ...Touch.WATCH_TAP, wrist: "right", approach: 0.5, dial: { type: "site", site: "handBackRight" },
    at: { from: { side: "shoulder" }, out: -0.5, up: 0.2, ahead: 0.9 },
  }), [
    actingPast("palmRight", "above", "shoulderRight", actingAt("tap1"), 0.03),
    actingMeets("indexTipLeft", "handBackRight", actingAt("tap1", "tap2")),
    actingApart("indexTipLeft", "handBackRight", actingAt("stroke"), { minimum: 0.02, maximum: 0.04 }),
  ]);
}

function watch(): IMotionFeatureCase {
  return actingCase("gesture-watch-tap", Touch.watchTap({ ...Touch.WATCH_TAP, wrist: "left", approach: 0.5 }), [
    actingOrder("stroke", "tap1", "tap2", "strokeEnd", "strokeLeave"),
    ...["tap1", "tap2"].map((tap) => actingApart("indexTipRight", "wristLeft", actingAt(tap), { maximum: 0.05 })),
    {
      type: "travel", point: { type: "region", region: "indexTipRight" }, from: actingEvent("stroke"), to: actingEvent("tap1"),
      minimum: Touch.WATCH_TAP.liftMetres - 0.01, maximum: Touch.WATCH_TAP.liftMetres + 0.01,
    },
    // The back of the wrist is turned up to be read.
    actingPast("handBackLeft", "above", "palmLeft", actingAt("tap1"), 0.005),
  ]);
}

function kisses(): readonly IMotionFeatureCase[] {
  return [kiss(), actingCase("gesture-chefs-kiss-high", Touch.chefsKiss({
    ...Touch.CHEFS_KISS, side: "left", approach: 0.4, to: { out: 0.6, up: 1 },
  }), [
    actingMeets("indexTipLeft", "mouth", actingDuring("open", "openLeave")),
    // The author throws the hand open over the head.
    actingPast("palmLeft", "above", "crown", actingAt("stroke"), 0.02),
    actingPast("palmLeft", "ahead", "handBackLeft", actingAt("stroke"), 0.005),
  ])];
}

function kiss(): IMotionFeatureCase {
  return actingCase("gesture-chefs-kiss", Touch.chefsKiss({ ...Touch.CHEFS_KISS, side: "right", approach: 0.4 }), [
    actingOrder("open", "openLeave", "stroke", "strokeLeave"),
    actingMeets("indexTipRight", "mouth", actingDuring("open", "openLeave")),
    actingApart("thumbTipRight", "indexTipRight", actingAt("open"), { maximum: 0.03 }),
    actingMoves("palmRight", "openLeave", "stroke", { minimum: 0.15 }),
    { type: "bend", bone: "rightIndexIntermediate", axis: "flexion", during: actingAt("stroke"), maximum: 15 },
    actingShows("mouthPucker", "openLeave", 0.5), actingShows("mouthSmileLeft", "stroke", 0.7),
    { type: "show", channel: "mouthPucker", maximum: 0.05, during: actingAt("stroke") },
    actingBends("head", "flexion", "stroke", -Touch.CHEFS_KISS.liftDegrees), still("right", "open"),
  ]);
}

function chin(): IMotionFeatureCase {
  return actingCase("gesture-chin-stroke", Touch.chinStroke({ ...Touch.CHIN_STROKE, side: "left", approach: 0.5 }), [
    actingOrder("stroke", "strokeEnd"),
    actingMeets("indexPadLeft", "jawLeft", actingAt("stroke", "strokeEnd")),
    actingMeets("indexPadLeft", "chin", half(Touch.CHIN_STROKE.repeat.count)),
    actingShows("eyeLookUpLeft", "stroke", 0.35), still("left"),
  ]);
}

function temples(): IMotionFeatureCase {
  const { radius, repeat } = Touch.TEMPLE_RUB;
  return actingCase("gesture-temple-rub", Touch.templeRub({ ...Touch.TEMPLE_RUB, sides: ["left", "right"], approach: 0.5 }), [
    actingOrder("stroke", "strokeEnd"),
    ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
      // The pads go round the temple and never leave its neighbourhood.
      actingApart(sided("middlePad", side), sided("temple", side), actingDuring("stroke", "strokeEnd"), { maximum: 2 * radius + 0.01 }),
      {
        type: "travel", point: { type: "region", region: sided("middlePad", side) }, from: actingEvent("stroke"),
        to: { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count) },
        minimum: 2 * radius - 0.01, maximum: 2 * radius + 0.01,
      },
    ]),
    actingShows("eyeBlinkLeft", "stroke", 0.9),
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
        minimum: squeeze[0] - 1, maximum: squeeze[0] + 1,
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
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", event, { maximum: 0.06 });
}

/** While the hand is in its place. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
