import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, AutoMovieHumanoidRegion } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureFeeling as Feeling } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureFeeling";
import { HAND_BREADTHS, HANDS, NECK_OVER_HIPS } from "../internal/bodyLengths";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingRises, actingSeatedCase,
} from "./actingCase";
import { workCase } from "./workCase";

/** The shoulders, the back and the hands go where the feeling puts them, and stay for as long as asked. */
export function gestureFeelingFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...shrugs(), palms(), offered(), ...bearings(), knees(), bracedKnees(), ...prayers(), ...prayed(), plea(), ...faces(), ...buried(),
  ];
}

function shrugs(): readonly IMotionFeatureCase[] {
  const up = (side: AutoMovieHumanSide): IMotionFeaturePromise =>
    actingRises(sided("shoulder", side), "start", "stroke", { minimum: 0.2, per: HAND_BREADTHS });
  const open = (side: AutoMovieHumanSide): IMotionFeaturePromise =>
    actingPast(sided("palm", side), "above", sided("handBack", side), STANDS, { minimum: 0.12, per: HAND_BREADTHS });
  return [
    ...(["full", "exasperated"] as const).map((form) => actingCase(`gesture-shrug-${form}`, Feeling.shrug({
      ...Feeling.SHRUGS[form], tilt: { side: "right", degrees: 8 },
    }), [
      up("left"), up("right"), open("left"), open("right"),
      actingPast("palmLeft", "left", "shoulderLeft", STANDS, { minimum: form === "full" ? 0.6 : 1.35, per: HAND_BREADTHS }),
      actingPast("palmRight", "right", "shoulderRight", STANDS, { minimum: form === "full" ? 0.6 : 1.35, per: HAND_BREADTHS }),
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
      actingMoves("palmLeft", "start", "stroke", { maximum: 0.85, per: HAND_BREADTHS }),
      ...facePromises(Feeling.SHRUGS.shouldersOnly.body.face, STANDS),
    ]),
    actingCase("gesture-shrug-oneHand", Feeling.shrug({ ...Feeling.SHRUGS.oneHand, side: "left" }), [
      up("left"), open("left"), actingPast("palmLeft", "left", "shoulderLeft", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
      actingRises("shoulderRight", "start", "stroke", { maximum: 0.11, per: HAND_BREADTHS }), still("left"),
    ]),
  ];
}

function palms(): IMotionFeatureCase {
  return actingCase("gesture-palms-up", Feeling.palmsUp({ sides: ["left", "right"], approach: 0.4, hold: 0.6 }), [
    actingPast("palmLeft", "above", "handBackLeft", STANDS, { minimum: 0.12, per: HAND_BREADTHS }),
    actingPast("palmRight", "above", "handBackRight", STANDS, { minimum: 0.12, per: HAND_BREADTHS }),
    actingPast("palmLeft", "ahead", "elbowLeft", STANDS, { minimum: 1.35, per: HAND_BREADTHS }),
    actingPast("palmLeft", "left", "palmRight", STANDS, { minimum: 1.05, per: HANDS }),
  ]);
}

/** A place of the author's own: one hand offered low and far out, as to a dog. */
function offered(): IMotionFeatureCase {
  return actingCase("gesture-palms-up-low", Feeling.palmsUp({
    sides: ["right"], approach: 0.4, hold: 0.6, at: { up: -1, out: 1.6 },
  }), [
    actingPast("palmRight", "above", "handBackRight", STANDS, { minimum: 0.12, per: HAND_BREADTHS }),
    actingPast("abdomen", "above", "palmRight", STANDS), actingPast("palmRight", "right", "shoulderRight", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
    still("right"),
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
      actingRises("crown", "start", "stroke", { maximum: -0.25, per: HAND_BREADTHS }), ...plumb("stroke", "strokeLeave"),
      actingBends("chest", "flexion", "end", 0),
    ]),
    // Hands that rest on something ride along with the back.
    actingCase("gesture-slump-kept", Feeling.slump({ ...SLUMP, arms: "kept" }), [
      actingBends("chest", "flexion", "stroke", SLUMP.roundDegrees),
      ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
        actingBends(`${side}UpperArm`, "flexion", "stroke", 0), actingBends(`${side}LowerArm`, "flexion", "stroke", 0),
      ]),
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
      ...facePromises(DEFEATED_SLUMP.body.face, actingDuring("stroke", "end")), ...plumb("sagged", "end"),
    ] }),
    actingCase("gesture-square-shoulders", Feeling.squareShoulders(SQUARE_SHOULDERS), [
      actingBends("chest", "flexion", "stroke", -SQUARE_SHOULDERS.openDegrees),
      actingBends("leftShoulder", "flexion", "stroke", -SQUARE_SHOULDERS.drawDegrees),
      actingBends("rightShoulder", "flexion", "stroke", -SQUARE_SHOULDERS.drawDegrees),
      // Both hands are closed: the longest finger's tip lies in the palm.
      ...SIDES.map((side) => actingApart(sided("middleTip", side), sided("palm", side), actingAt("stroke"), { maximum: 0.6, per: HAND_BREADTHS })),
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

/**
 * Both arms hang down almost straight, however the back bends. They are stretched to the
 * 0.98 and let 8 degrees outward that the slump states, so the line from the shoulder to
 * the wrist stands that far from the plumb line, and two about equal lengths meet at twice
 * the arccosine of the stretch.
 */
function plumb(from: string, to: string): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side): IMotionFeaturePromise[] => [
    {
      type: "past", point: { type: "joint", bone: `${side}Hand` }, of: { type: "joint", bone: `${side}UpperArm` },
      along: { x: 0, y: -1, z: 0 }, as: "share", during: actingDuring(from, to), minimum: Math.cos((8 + ATTITUDE) * Math.PI / 180),
    },
    { type: "bend", bone: `${side}LowerArm`, axis: "flexion", during: actingDuring(from, to), maximum: 2 * Math.acos(0.98) * 180 / Math.PI + ATTITUDE },
  ]);
}

/** The hands hang limp in {@link knees}; here they brace on the thighs. */
function bracedKnees(): IMotionFeatureCase {
  return workCase({ name: "gesture-drop-to-knees-braced", play: Feeling.dropToKnees({
    ...Feeling.DROP_TO_KNEES, knee: "left", hands: { thighs: 0.5 },
  }), promises: [
    actingOrder("kneeContact", "secondKnee", "settled"),
    { type: "height", bones: ["leftLowerLeg"], during: actingAt("kneeContact"), minimum: -SITE, maximum: SITE },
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
    { type: "height", bones: ["rightLowerLeg"], during: actingAt("kneeContact"), minimum: -SITE, maximum: SITE },
    { type: "height", bones: ["leftLowerLeg"], during: actingAt("settled"), minimum: -SITE, maximum: SITE },
    actingBends("head", "flexion", "settled", Feeling.DROP_TO_KNEES.nodDegrees),
    { type: "end", base: "kneeling" },
  ] });
}

/** The palms lie on each other before the breast, the nose or the brow. */
function prayers(): readonly IMotionFeatureCase[] {
  const place = {
    sternum: actingPast("chin", "above", "palmLeft", actingAt("stroke"), { minimum: 0.9, per: HAND_BREADTHS }),
    clasped: actingPast("chin", "above", "palmLeft", actingAt("stroke"), { minimum: 0.35, per: HAND_BREADTHS }),
    nose: actingApart("thumbTipLeft", "nose", actingAt("stroke"), { maximum: 0.95, per: HAND_BREADTHS }),
    forehead: actingApart("thumbTipLeft", "noseBridge", actingAt("stroke"), { maximum: 0.95, per: HAND_BREADTHS }),
  } as const;
  return (["namaste", "gassho", "thaiWaiPeer", "thaiWaiElder", "thaiWaiReverent", "claspedPrayer"] as const)
    .map((manner) => {
      const prayer = Feeling.PRAYERS[manner];
      const { body } = prayer;
      return actingCase(`gesture-prayer-${manner}`, Feeling.prayer({ ...prayer, approach: 0.6 }), [
        actingOrder("stroke", "strokeLeave"),
        actingMeets("palmLeft", "palmRight", STANDS),
        actingPast("middleTipLeft", "above", "wristLeft", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
        actingBends("head", "flexion", "stroke", body.angles.head[0]),
        place[prayer.form],
        ...(!("lean" in body) ? [] : [{
          type: "travel", measure: "floor", point: { type: "joint", bone: "neck" }, from: actingEvent("start"),
          to: actingEvent("stroke"), minimum: NECK_OVER_HIPS * Math.sin((body.lean * Math.PI) / 180),
        } satisfies IMotionFeaturePromise]),
      ]);
    });
}

/** The forms that no named manner takes: under the chin, flat or laced, and over the head. */
function prayed(): readonly IMotionFeatureCase[] {
  const under = [
    actingPast("chin", "above", "palmLeft", STANDS), actingPast("palmLeft", "above", "sternum", STANDS),
    actingApart("palmLeft", "chin", STANDS, { maximum: 2.2, per: HAND_BREADTHS }),
  ];
  const place = {
    chin: under, claspedChin: under, overhead: [actingPast("palmLeft", "above", "crown", STANDS, { minimum: 1.15, per: HAND_BREADTHS })],
  } as const;
  return (["chin", "claspedChin", "overhead"] as const).map((form) =>
    actingCase(`gesture-prayer-${form}`, Feeling.prayer({ form, approach: 0.6, hold: 0.8 }), [
      actingMeets("palmLeft", "palmRight", STANDS), actingPast("middleTipLeft", "above", "wristLeft", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
      ...place[form],
    ]));
}

function plea(): IMotionFeatureCase {
  const { repeat } = Feeling.PLEAD_BEG;
  return actingCase("gesture-plead-beg", Feeling.pleadBeg({ ...Feeling.PLEAD_BEG, approach: 0.4 }), [
    actingOrder("stroke", "strokeEnd", "strokeLeave"),
    actingMeets("palmLeft", "palmRight", STANDS),
    {
      type: "travel", measure: "height", point: { type: "region", region: "palmLeft" }, from: actingEvent("stroke"),
      to: { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count) },
      maximum: -0.35, per: HAND_BREADTHS,
    },
    actingRises("palmLeft", "stroke", "strokeEnd", { minimum: -0.2, maximum: 0.2, per: HAND_BREADTHS }),
    ...facePromises(Feeling.PLEAD_BEG.body.face, STANDS),
  ]);
}

/** One hand on the face. */
function faces(): readonly IMotionFeatureCase[] {
  const { FACEPALMS: { singleSlap, slideDown }, PINCH_BRIDGE } = Feeling;
  return [
    actingCase("gesture-facepalm", Feeling.facepalm({ ...singleSlap, side: "right" }), [
      actingMeets("palmRight", "forehead", STANDS), ...facePromises(singleSlap.body.face, STANDS), still("right"),
    ]),
    actingCase("gesture-facepalm-slide", Feeling.facepalm({ ...slideDown, side: "left" }), [
      actingOrder("stroke", "strokeLeave", "bridge", "wiped"),
      actingMeets("palmLeft", "forehead", STANDS),
      actingMeets("palmLeft", "noseBridge", actingAt("bridge")),
      actingMeets("palmLeft", "mouth", actingAt("wiped")),
      still("left"),
    ]),
    ...(["left", "right"] as const).map((side) => actingCase(`gesture-pinch-bridge-${side}`, Feeling.pinchBridge({
      ...PINCH_BRIDGE, side, approach: 0.5,
    }), [
      // Each pad lies on its own flank, half the stated width from the middle, to a site's tolerance in radii of the head.
      ...(["thumbPad", "indexPad"] as const).map((pad): IMotionFeaturePromise => ({
        type: "apart", a: { type: "region", region: sided(pad, side) }, b: { type: "region", region: "noseBridge" },
        during: STANDS, per: { measures: ["headRadius"] }, minimum: PINCH_BRIDGE.width / 2 - 0.05, maximum: PINCH_BRIDGE.width / 2 + 0.05,
      })),
      // The bridge lies between the two: the thumb on the hand's own side of it.
      actingPast(sided("thumbPad", side), side, sided("indexPad", side), STANDS, { minimum: 0.12, per: HAND_BREADTHS }),
      ...facePromises(PINCH_BRIDGE.body.face, STANDS), still(side),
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
      ...both("palm", (side) => sided("temple", side)), actingRises("crown", "start", "stroke", { maximum: -0.35, per: HAND_BREADTHS }),
    ]),
    actingCase("gesture-head-in-hands-cheeks", Feeling.headInHands({ ...standing, cover: "cheek", approach: 0.8 }), [
      ...both("palm", (side) => sided("cheek", side)),
    ]),
    actingSeatedCase("gesture-head-in-hands-elbowsOnKnees", Feeling.headInHands(elbowsOnKnees), [
      actingOrder("stroke", "strokeLeave"),
      ...both("elbow", (side) => sided("knee", side)), ...laidIn(),
      { type: "end", base: "seated" },
    ]),
    // The author names where the elbows rest: here on the tops of the thighs, short of the knees.
    actingSeatedCase("gesture-head-in-hands-elbowsOnDesk", Feeling.headInHands({
      ...Feeling.HEADS_IN_HANDS.elbowsOnDesk,
      elbows: { left: { type: "site", site: "thighFrontLeft" }, right: { type: "site", site: "thighFrontRight" } },
    }), [
      ...both("elbow", (side) => sided("thighFront", side)), ...laidIn(),
      { type: "end", base: "seated" },
    ]),
  ];
}

/** The forehead lies in both palms: on their skin, and no farther from the middle of either than a palm is broad. */
function laidIn(): readonly IMotionFeaturePromise[] {
  return SIDES.flatMap((side): IMotionFeaturePromise[] => {
    const [a, b] = [{ type: "region", region: "forehead" }, { type: "region", region: sided("palm", side) }] as const;
    return [
      { type: "meet", a, b, during: STANDS, on: "surface" },
      { type: "apart", a, b, during: STANDS, maximum: 1, per: { measures: ["handBreadth"] } },
    ];
  });
}

function still(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", "stroke", { maximum: 0.85, per: HAND_BREADTHS });
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

const { FILM_SITE: SITE, FILM_SITE_ATTITUDE: ATTITUDE } = AutoMovieGeometryFilmToleranceOperations;

/** While the attitude stands. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");