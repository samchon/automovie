import type { AutoMovieHumanSide, AutoMovieHumanoidRegion } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureFeeling as Feeling } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureFeeling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingRises, actingSeatedCase, actingShows,
} from "./actingCase";
import { workCase } from "./workCase";

/** The shoulders, the back and the hands go where the feeling puts them, and stay for as long as asked. */
export function gestureFeelingFeatures(): readonly IMotionFeatureCase[] {
  return [...shrugs(), palms(), ...bearings(), knees(), bracedKnees(), ...prayers(), plea(), ...faces(), ...buried()];
}

function shrugs(): readonly IMotionFeatureCase[] {
  const up = (side: AutoMovieHumanSide): IMotionFeaturePromise =>
    actingRises(sided("shoulder", side), "start", "stroke", { minimum: 0.015 });
  const open = (side: AutoMovieHumanSide): IMotionFeaturePromise =>
    actingPast(sided("palm", side), "above", sided("handBack", side), STANDS, 0.01);
  return [
    ...(["full", "exasperated"] as const).map((form) => actingCase(`gesture-shrug-${form}`, Feeling.shrug({
      ...Feeling.SHRUGS[form], tilt: { side: "right", degrees: 8 },
    }), [
      up("left"), up("right"), open("left"), open("right"),
      actingPast("palmLeft", "left", "shoulderLeft", STANDS, form === "full" ? 0.05 : 0.12),
      actingPast("palmRight", "right", "shoulderRight", STANDS, form === "full" ? 0.05 : 0.12),
      actingBends("head", "abduction", "stroke", 8),
    ])),
    actingCase("gesture-shrug-shouldersOnly", Feeling.shrug({
      ...Feeling.SHRUGS.shouldersOnly, tilt: { side: "left", degrees: 8 },
    }), [
      up("left"), up("right"),
      actingBends("leftShoulder", "abduction", "stroke", Feeling.SHRUGS.shouldersOnly.raiseDegrees),
      actingBends("rightShoulder", "abduction", "stroke", Feeling.SHRUGS.shouldersOnly.raiseDegrees),
      actingBends("head", "abduction", "stroke", -8), actingBends("head", "abduction", "end", 0),
      // The hands only ride along on the shoulders.
      actingMoves("palmLeft", "start", "stroke", { maximum: 0.08 }),
      actingShows("mouthFrownLeft", "stroke", 0.35),
    ]),
    actingCase("gesture-shrug-oneHand", Feeling.shrug({ ...Feeling.SHRUGS.oneHand, side: "left" }), [
      up("left"), open("left"), actingPast("palmLeft", "left", "shoulderLeft", STANDS, 0.05),
      actingRises("shoulderRight", "start", "stroke", { maximum: 0.01 }), still("left"),
    ]),
  ];
}

function palms(): IMotionFeatureCase {
  return actingCase("gesture-palms-up", Feeling.palmsUp({ sides: ["left", "right"], approach: 0.4, hold: 0.6 }), [
    actingPast("palmLeft", "above", "handBackLeft", STANDS, 0.01),
    actingPast("palmRight", "above", "handBackRight", STANDS, 0.01),
    actingPast("palmLeft", "ahead", "elbowLeft", STANDS, 0.12),
    actingPast("palmLeft", "left", "palmRight", STANDS, 0.2),
  ]);
}

/** A slump and its opposite. Without a way back the attitude stays to the end. */
function bearings(): readonly IMotionFeatureCase[] {
  const { SLUMP, DEFEATED_SLUMP, SQUARE_SHOULDERS } = Feeling;
  return [
    actingCase("gesture-slump", Feeling.slump(SLUMP), [
      actingOrder("stroke", "strokeLeave"),
      actingBends("chest", "flexion", "stroke", SLUMP.roundDegrees),
      actingBends("leftShoulder", "abduction", "stroke", -SLUMP.dropDegrees),
      actingBends("head", "flexion", "stroke", SLUMP.nodDegrees),
      actingRises("crown", "start", "stroke", { maximum: -0.02 }),
      actingBends("chest", "flexion", "end", 0),
    ]),
    // The face stays with the slump, so nothing comes after it.
    workCase({ name: "gesture-defeated-slump", play: Feeling.defeatedSlump(DEFEATED_SLUMP), promises: [
      actingOrder("sagged", "stroke"),
      // The shoulders have given way before the head begins to fall.
      actingBends("rightShoulder", "flexion", "sagged", DEFEATED_SLUMP.rollDegrees),
      actingBends("head", "flexion", "sagged", 0),
      actingBends("head", "flexion", "stroke", DEFEATED_SLUMP.nodDegrees),
      actingBends("chest", "flexion", "end", DEFEATED_SLUMP.roundDegrees),
      actingBends("head", "flexion", "end", DEFEATED_SLUMP.nodDegrees),
      actingShows("eyeDroopLeft", "end", 0.35),
    ] }),
    actingCase("gesture-square-shoulders", Feeling.squareShoulders(SQUARE_SHOULDERS), [
      actingBends("chest", "flexion", "stroke", -SQUARE_SHOULDERS.openDegrees),
      actingBends("leftShoulder", "flexion", "stroke", -SQUARE_SHOULDERS.drawDegrees),
      actingBends("rightShoulder", "flexion", "stroke", -SQUARE_SHOULDERS.drawDegrees),
      { type: "bend", bone: "leftIndexIntermediate", axis: "flexion", during: actingAt("stroke"), minimum: 60 },
      { type: "bend", bone: "rightIndexIntermediate", axis: "flexion", during: actingAt("stroke"), minimum: 60 },
      actingBends("chest", "flexion", "end", 0),
    ]),
    // Open hands, and no way back: the bearing lasts to the end.
    actingCase("gesture-square-shoulders-open", Feeling.squareShoulders({
      openDegrees: 8, drawDegrees: 8, liftDegrees: 3, chinDegrees: 4, fists: false, approach: 0.45, hold: 0.8,
    }), [
      actingBends("chest", "flexion", "end", -8), actingBends("head", "flexion", "end", -4),
      actingBends("leftShoulder", "abduction", "stroke", 3),
      actingBends("leftIndexIntermediate", "flexion", "stroke", 0),
    ]),
  ];
}

/** The hands hang limp in {@link knees}; here they brace on the thighs. */
function bracedKnees(): IMotionFeatureCase {
  return workCase({ name: "gesture-drop-to-knees-braced", play: Feeling.dropToKnees({
    ...Feeling.DROP_TO_KNEES, knee: "left", hands: { thighs: 0.5 },
  }), promises: [
    actingOrder("kneeContact", "secondKnee", "settled"),
    { type: "height", bones: ["leftLowerLeg"], during: actingAt("kneeContact"), minimum: -0.01, maximum: 0.03 },
    actingMeets("palmLeft", "thighFrontLeft", actingAt("settled")),
    actingMeets("palmRight", "thighFrontRight", actingAt("settled")),
    { type: "end", base: "kneeling" },
  ] });
}

function knees(): IMotionFeatureCase {
  const { seconds } = Feeling.DROP_TO_KNEES;
  return workCase({ name: "gesture-drop-to-knees", play: Feeling.dropToKnees({ ...Feeling.DROP_TO_KNEES, knee: "right" }), promises: [
    actingOrder("kneeContact", "secondKnee", "settled"),
    { type: "last", from: actingEvent("settled"), to: actingEvent("end"), minimum: seconds.hold - 1e-6 },
    { type: "height", bones: ["rightLowerLeg"], during: actingAt("kneeContact"), minimum: -0.01, maximum: 0.03 },
    { type: "height", bones: ["leftLowerLeg"], during: actingAt("settled"), minimum: -0.01, maximum: 0.03 },
    actingBends("head", "flexion", "settled", Feeling.DROP_TO_KNEES.nodDegrees),
    { type: "end", base: "kneeling" },
  ] });
}

/** The palms lie on each other before the breast, the nose or the brow. */
function prayers(): readonly IMotionFeatureCase[] {
  const place = {
    sternum: actingPast("chin", "above", "palmLeft", actingAt("stroke"), 0.08),
    clasped: actingPast("chin", "above", "palmLeft", actingAt("stroke"), 0.03),
    nose: actingApart("thumbTipLeft", "nose", actingAt("stroke"), { maximum: 0.09 }),
    forehead: actingApart("thumbTipLeft", "noseBridge", actingAt("stroke"), { maximum: 0.09 }),
  } as const;
  return (["namaste", "gassho", "thaiWaiPeer", "thaiWaiElder", "thaiWaiReverent", "claspedPrayer"] as const)
    .map((manner) => {
      const prayer = Feeling.PRAYERS[manner];
      const { body } = prayer;
      return actingCase(`gesture-prayer-${manner}`, Feeling.prayer({ ...prayer, approach: 0.6 }), [
        actingOrder("stroke", "strokeLeave"),
        actingMeets("palmLeft", "palmRight", STANDS),
        actingPast("middleTipLeft", "above", "wristLeft", STANDS, 0.05),
        actingBends("head", "flexion", "stroke", body.angles.head[0]),
        place[prayer.form],
        ...(!("lean" in body) ? [] : [{
          type: "travel", measure: "floor", point: { type: "joint", bone: "neck" }, from: actingEvent("start"),
          // The neck is about half a metre from the hips the trunk leans at.
          to: actingEvent("stroke"), minimum: 0.4 * Math.sin((body.lean * Math.PI) / 180),
        } satisfies IMotionFeaturePromise]),
      ]);
    });
}

function plea(): IMotionFeatureCase {
  const { repeat } = Feeling.PLEAD_BEG;
  return actingCase("gesture-plead-beg", Feeling.pleadBeg({ ...Feeling.PLEAD_BEG, approach: 0.4 }), [
    actingOrder("stroke", "strokeEnd", "strokeLeave"),
    actingMeets("palmLeft", "palmRight", STANDS),
    {
      type: "travel", measure: "height", point: { type: "region", region: "palmLeft" }, from: actingEvent("stroke"),
      to: { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count) },
      maximum: -0.03,
    },
    actingRises("palmLeft", "stroke", "strokeEnd", { minimum: -0.02, maximum: 0.02 }),
    actingShows("browInnerUpLeft", "stroke", 0.6),
  ]);
}

/** One hand on the face. */
function faces(): readonly IMotionFeatureCase[] {
  const { singleSlap, slideDown } = Feeling.FACEPALMS;
  return [
    actingCase("gesture-facepalm", Feeling.facepalm({ ...singleSlap, side: "right" }), [
      actingMeets("palmRight", "forehead", STANDS), actingShows("eyeBlinkLeft", "stroke", 0.9), still("right"),
    ]),
    actingCase("gesture-facepalm-slide", Feeling.facepalm({ ...slideDown, side: "left" }), [
      actingOrder("stroke", "strokeLeave", "bridge", "wiped"),
      actingMeets("palmLeft", "forehead", STANDS),
      actingMeets("palmLeft", "noseBridge", actingAt("bridge")),
      actingMeets("palmLeft", "mouth", actingAt("wiped")),
      still("left"),
    ]),
    ...(["left", "right"] as const).map((side) => actingCase(`gesture-pinch-bridge-${side}`, Feeling.pinchBridge({
      ...Feeling.PINCH_BRIDGE, side, approach: 0.5,
    }), [
      actingApart(sided("thumbPad", side), "noseBridge", STANDS, { maximum: 0.025 }),
      actingApart(sided("indexPad", side), "noseBridge", STANDS, { maximum: 0.025 }),
      // The bridge lies between the two: the thumb on the hand's own side of it.
      actingPast(sided("thumbPad", side), side, sided("indexPad", side), STANDS, 0.01),
      actingShows("eyeBlinkLeft", "stroke", 0.9), still(side),
    ])),
  ];
}

/** The face rests in both hands, standing or over propped elbows. */
function buried(): readonly IMotionFeatureCase[] {
  const { standing, elbowsOnKnees } = Feeling.HEADS_IN_HANDS;
  const both = (hand: "palm" | "elbow", on: (side: AutoMovieHumanSide) => AutoMovieHumanoidRegion): IMotionFeaturePromise[] =>
    (["left", "right"] as const).map((side) => actingMeets(sided(hand, side), on(side), STANDS));
  return [
    actingCase("gesture-head-in-hands-temples", Feeling.headInHands({ ...standing, approach: 0.8 }), [
      ...both("palm", (side) => sided("temple", side)), actingRises("crown", "start", "stroke", { maximum: -0.03 }),
    ]),
    actingCase("gesture-head-in-hands-cheeks", Feeling.headInHands({ ...standing, cover: "cheek", approach: 0.8 }), [
      ...both("palm", (side) => sided("cheek", side)),
    ]),
    actingSeatedCase("gesture-head-in-hands-elbowsOnKnees", Feeling.headInHands(elbowsOnKnees), [
      actingOrder("stroke", "strokeLeave"),
      ...both("elbow", (side) => sided("knee", side)),
      {
        type: "apart", a: { type: "region", region: "forehead" }, b: { type: "region", region: "palmLeft" },
        during: STANDS, maximum: 0.12,
      },
      {
        type: "apart", a: { type: "region", region: "forehead" }, b: { type: "region", region: "palmRight" },
        during: STANDS, maximum: 0.12,
      },
      { type: "end", base: "seated" },
    ]),
    // The author names where the elbows rest: here on the tops of the thighs, short of the knees.
    actingSeatedCase("gesture-head-in-hands-elbowsOnDesk", Feeling.headInHands({
      ...Feeling.HEADS_IN_HANDS.elbowsOnDesk,
      elbows: { left: { type: "site", site: "thighFrontLeft" }, right: { type: "site", site: "thighFrontRight" } },
    }), [
      ...both("elbow", (side) => sided("thighFront", side)),
      { type: "end", base: "seated" },
    ]),
  ];
}

function still(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", "stroke", { maximum: 0.08 });
}

/** While the attitude stands. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");