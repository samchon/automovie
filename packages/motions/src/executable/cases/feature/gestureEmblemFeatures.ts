import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { facialRecipe } from "../../../internal/facial-expression/facialRecipe";
import { FOLDED_FINGER } from "../../../internal/hand/FOLDED_FINGER";
import { posedDigit } from "../../../internal/hand/posedDigit";
import { CLOSED_LIDS } from "../../../internal/oculomotor/CLOSED_LIDS";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureEmblem as Emblem } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureEmblem";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder,
  actingPast, actingRests, actingRises, actingSpares,
} from "./actingCase";

/** Each sign shows the fingers and the turn of the palm that give it its meaning. */
export function gestureEmblemFeatures(): readonly IMotionFeatureCase[] {
  return [...signs(), ...shots(), ...pulses(), ...hearts(), ...crossed(), ...cuts(), timeOut(), moneyRub()];
}

function signs(): readonly IMotionFeatureCase[] {
  const { approve, disapprove, cheerful } = Emblem.SIGNS;
  return [
    actingCase("gesture-thumbs-up", Emblem.thumbsUp({ ...approve, approach: 0.4, sides: ["right"] }), [
      actingPast("thumbTipRight", "above", "indexTipRight", STANDS, { minimum: 0.45, per: HAND_BREADTHS }),
      ...digitPromises("right", "thumbUp", STANDS),
      actingBends("head", "flexion", "stroke", approve.body.angles.head[0]), ...facePromises(approve.body.face, STANDS), still("right"),
    ]),
    actingCase("gesture-thumbs-up-both", Emblem.thumbsUp({ ...approve, approach: 0.4, sides: ["left", "right"] }), [
      actingPast("thumbTipLeft", "above", "indexTipLeft", STANDS, { minimum: 0.45, per: HAND_BREADTHS }),
      actingPast("thumbTipRight", "above", "indexTipRight", STANDS, { minimum: 0.45, per: HAND_BREADTHS }),
      actingPast("palmLeft", "left", "palmRight", STANDS, { minimum: 1.15, per: HAND_BREADTHS }),
    ]),
    actingCase("gesture-thumbs-down", Emblem.thumbsDown({ ...disapprove, approach: 0.4, sides: ["left"] }), [
      actingPast("thumbTipLeft", "below", "indexTipLeft", STANDS, { minimum: 0.45, per: HAND_BREADTHS }),
      ...digitPromises("left", "thumbUp", STANDS), ...facePromises(disapprove.body.face, STANDS), still("left"),
    ]),
    // A place of the author's own: over the head, for somebody across the street.
    actingCase("gesture-thumbs-up-overhead", Emblem.thumbsUp({
      ...approve, approach: 0.6, sides: ["left"], at: { from: { region: "crown" }, up: 0.5, ahead: 0.2 },
    }), [
      actingPast("palmLeft", "above", "crown", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
      actingPast("thumbTipLeft", "above", "indexTipLeft", STANDS, { minimum: 0.45, per: HAND_BREADTHS }),
      ...digitPromises("left", "thumbUp", STANDS), still("left"),
    ]),
    actingCase("gesture-ok-sign", Emblem.okSign({ ...approve, approach: 0.4, sides: ["right"] }), [
      actingMeets("indexTipRight", "thumbTipRight", STANDS),
      actingPast("middleTipRight", "above", "wristRight", STANDS, { minimum: 1.35, per: HAND_BREADTHS }),
      ...digitPromises("right", "ok", STANDS), still("right"),
    ]),
    ...([["chest", "out", "right"], ["cheek", "in", "left"]] as const).map(([place, palmFacing, side]) =>
      actingCase(`gesture-victory-${place}-${palmFacing}`, Emblem.victorySign({
        ...cheerful, approach: 0.4, sides: [side], place, palmFacing,
      }), [
        actingApart(sided("indexTip", side), sided("middleTip", side), STANDS, { minimum: 0.35, per: HAND_BREADTHS }),
        ...digitPromises(side, "victory", STANDS),
        actingPast(sided("palm", side), palmFacing === "out" ? "ahead" : "behind", sided("handBack", side), STANDS, 0.01),
        place === "cheek"
          ? actingApart(sided("palm", side), sided("cheek", side), STANDS, { maximum: 2.2, per: HAND_BREADTHS })
          : actingPast(sided("palm", side), "ahead", sided("shoulder", side), STANDS, { minimum: 1.15, per: HAND_BREADTHS }),
        still(side),
      ])),
  ];
}

/** The barrel is on the target, the thumb falls, and the hand kicks up after it. */
function shots(): readonly IMotionFeatureCase[] {
  // So far to the left ahead that the line to it is the same from either shoulder.
  const toward = { x: 0.6, y: 0, z: 0.8 } as const;
  const target = {
    type: "world",
    transform: {
      position: { x: toward.x * 100, y: 1.4, z: toward.z * 100 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  } as const;
  const { recoil, hammer, kickDegrees } = Emblem.FINGER_GUN;
  const kicked = (side: AutoMovieHumanSide, shot: number, next: string): IMotionFeaturePromise => ({
    type: "bend", bone: `${side}Hand`, axis: "flexion", since: actingEvent(`aimed${shot}`),
    during: { type: "at", instants: [
      { type: "share", from: actingEvent(`aimed${shot}Leave`), to: actingEvent(next), share: 0.5 },
    ] },
    minimum: -kickDegrees - ANGLE, maximum: -kickDegrees + ANGLE,
  });
  const fired = (side: AutoMovieHumanSide, shot: number): readonly IMotionFeaturePromise[] => [
    { type: "faces", point: { type: "region", region: sided("indexTip", side) }, toward, during: actingAt(`aimed${shot}`), maximum: ATTITUDE },
    actingBends(`${side}ThumbProximal`, "flexion", `aimed${shot}Leave`, hammer[1], `aimed${shot}`),
  ];
  return [
    actingCase("gesture-finger-gun", Emblem.fingerGun({
      ...Emblem.FINGER_GUN, sides: ["right"], target, wink: "right", approach: 0.4,
    }), [
      actingOrder("aimed1", "aimed1Leave", "rested", "restedLeave"),
      ...fired("right", 1), kicked("right", 1, "rested"),
      // One eye is shut at the shot and open again after it, and the other one stays out of it.
      ...facePromises(facialRecipe("wink", { eyeBlinkRight: CLOSED_LIDS.eyeBlinkRight }), actingAt("aimed1Leave")),
      actingRests("eyeBlinkRight", "rested"), actingSpares("eyeBlinkLeft", "aimed1Leave"),
      ...digitPromises("right", "fingerGun", actingAt("aimed1")), still("right", "aimed1"),
    ]),
    actingCase("gesture-finger-gun-double", Emblem.fingerGun({
      ...Emblem.FINGER_GUN, sides: ["left"], target, shots: 2, barrels: "two", approach: 0.4,
    }), [
      actingOrder("aimed1", "aimed1Leave", "aimed2", "aimed2Leave", "rested", "restedLeave"),
      ...fired("left", 1), ...fired("left", 2), kicked("left", 1, "aimed2"), kicked("left", 2, "rested"),
      {
        type: "last", from: actingEvent("aimed1Leave"), to: actingEvent("aimed2"),
        minimum: recoil - CLOCK, maximum: recoil + CLOCK,
      },
      // Two fingers make the barrel.
      ...digitPromises("left", [
        posedDigit("index", [0, 0, 0]), posedDigit("middle", [0, 0, 0]),
        posedDigit("ring", FOLDED_FINGER), posedDigit("little", FOLDED_FINGER),
      ], actingAt("aimed1", "aimed2")),
      still("left", "aimed1"),
    ]),
  ];
}

/** A sign that moves is at its far end half a cycle after it stands, and back a whole one after. */
function pulses(): readonly IMotionFeatureCase[] {
  const { rock, hangLoose, playfulClaws } = Emblem.PULSES;
  const half = (count: number): IMotionFeatureCase.IShare => ({
    type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * count),
  });
  return [
    actingCase("gesture-rock-horns", Emblem.rockHorns({ ...rock, approach: 0.4, sides: ["right"] }), [
      actingOrder("stroke", "strokeEnd", "strokeLeave"),
      ...digitPromises("right", "horns", STANDS),
      actingPast("indexTipRight", "above", "shoulderRight", actingAt("stroke"), { minimum: 0.8, per: HANDS }),
      { type: "travel", measure: "height", point: { type: "region", region: "palmRight" }, from: actingEvent("stroke"), to: half(rock.repeat.count), maximum: -0.45, per: HAND_BREADTHS },
      still("right"),
    ]),
    actingCase("gesture-shaka", Emblem.shaka({ ...hangLoose, approach: 0.4, sides: ["left"] }), [
      ...digitPromises("left", "shaka", STANDS),
      actingApart("thumbTipLeft", "littleTipLeft", actingAt("stroke"), { minimum: 1.35, per: HAND_BREADTHS }),
      { type: "travel", point: { type: "region", region: "thumbTipLeft" }, from: actingEvent("stroke"), to: half(hangLoose.repeat.count), minimum: 0.45, per: HAND_BREADTHS },
      still("left"),
    ]),
    // Both ends of the pump are moved, from beside the head to straight above it.
    actingCase("gesture-rock-horns-overhead", Emblem.rockHorns({
      ...rock, approach: 0.6, sides: ["left"],
      at: { from: { region: "crown" }, out: 0.4, up: 0.9, ahead: 0 },
      to: { from: { region: "crown" }, out: 0.4, up: 0.6, ahead: 0.2 },
    }), [
      actingPast("palmLeft", "above", "crown", actingDuring("stroke", "strokeLeave"), { minimum: 0.6, per: HAND_BREADTHS }),
      { type: "travel", measure: "height", point: { type: "region", region: "palmLeft" }, from: actingEvent("stroke"), to: half(rock.repeat.count), maximum: -0.45, per: HAND_BREADTHS },
      ...digitPromises("left", "horns", STANDS), still("left"),
    ]),
    ...(["cheek", "chest"] as const).map((place) => actingCase(`gesture-claws-${place}`, Emblem.clawPose({
      ...playfulClaws, approach: 0.4, place,
    }), [
      ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
        // Every finger is hooked, not folded.
        ...digitPromises(side, "claw", STANDS),
        actingPast(sided("palm", side), "ahead", sided("handBack", side), actingAt("stroke"), 0.01),
        { type: "travel", along: { x: 0, y: 0, z: 1 }, point: { type: "region", region: sided("palm", side) }, from: actingEvent("stroke"), to: half(1), minimum: 0.25, per: HAND_BREADTHS },
        place === "cheek"
          ? actingPast(sided("middleTip", side), "above", "chin", actingAt("stroke"))
          : actingPast("chin", "above", sided("palm", side), actingAt("stroke")),
      ]),
    ])),
  ];
}

/** The two halves of the heart meet at the tips. */
function hearts(): readonly IMotionFeatureCase[] {
  const { twoHandHeart, fingerHeart, overheadHeart } = Emblem.HEART_STYLES;
  const met: readonly IMotionFeaturePromise[] = [
    actingMeets("thumbTipLeft", "thumbTipRight", STANDS), actingMeets("indexTipLeft", "indexTipRight", STANDS),
    // The heart is open between the palms.
    actingApart("palmLeft", "palmRight", STANDS, { minimum: 0.6, per: HAND_BREADTHS }),
  ];
  return [
    actingCase("gesture-heart-twoHandHeart", Emblem.heartHands({ ...twoHandHeart, approach: 0.6 }), [
      ...met, actingPast("indexTipLeft", "above", "thumbTipLeft", STANDS, { minimum: 0.25, per: HAND_BREADTHS }),
      actingPast("chin", "above", "palmLeft", STANDS),
    ]),
    actingCase("gesture-heart-overheadHeart", Emblem.heartHands({ ...overheadHeart, approach: 0.8 }), [
      ...met, actingPast("palmLeft", "above", "crown", STANDS, { minimum: 0.25, per: HAND_BREADTHS }), actingPast("palmRight", "above", "crown", STANDS, { minimum: 0.25, per: HAND_BREADTHS }),
    ]),
    actingCase("gesture-heart-fingerHeart", Emblem.heartHands({ ...fingerHeart, side: "right", approach: 0.4 }), [
      actingMeets("thumbPadRight", "indexPadRight", STANDS),
      ...digitPromises("right", "fingerHeart", STANDS), still("right"),
    ]),
  ];
}

function crossed(): readonly IMotionFeatureCase[] {
  const { hopeful, behindBack } = Emblem.CROSS_FINGERS;
  return [
    actingCase("gesture-cross-fingers-hopeful", Emblem.crossFingers({ ...hopeful, sides: ["right"], approach: 0.4 }), [
      actingMeets("middlePadRight", "indexPadRight", STANDS),
      ...digitPromises("right", "crossed", STANDS), actingPast("middleTipRight", "above", "wristRight", STANDS, { minimum: 1.15, per: HAND_BREADTHS }),
      ...facePromises(hopeful.body.face, STANDS), still("right"),
    ]),
    actingCase("gesture-cross-fingers-behindBack", Emblem.crossFingers({ ...behindBack, sides: ["left"], approach: 0.6 }), [
      actingMeets("handBackLeft", "lowerBack", STANDS),
      actingMeets("middlePadLeft", "indexPadLeft", STANDS), ...digitPromises("left", "crossed", STANDS), still("left"),
    ]),
    // Higher up and to the hand's own side.
    actingCase("gesture-cross-fingers-kidney", Emblem.crossFingers({
      ...behindBack, sides: ["right"], site: "kidneyRight", approach: 0.6,
    }), [
      actingMeets("handBackRight", "kidneyRight", STANDS),
      actingMeets("middlePadRight", "indexPadRight", STANDS), ...digitPromises("right", "crossed", STANDS), still("right"),
    ]),
  ];
}

/** The tip crosses from the other side of the throat to the hand's own, close by and without touching. */
function cuts(): readonly IMotionFeatureCase[] {
  return ([["threat", "right", "indexTip"], ["offAir", "left", "middleTip"]] as const).map(([manner, side, tip]) => {
    const { count, slash } = Emblem.CUTS[manner];
    const out: number = side === "left" ? 1 : -1;
    const names: readonly string[] = Array.from({ length: count }, (_, i) => String(i + 1));
    return actingCase(`gesture-cut-throat-${manner}`, Emblem.cutThroat({ ...Emblem.CUTS[manner], side, approach: 0.4 }), [
      actingOrder(...names.flatMap((n) => [`drawn${n}`, `cut${n}`])),
      ...names.flatMap((n): IMotionFeaturePromise[] => [
        { type: "travel", point: { type: "region", region: sided(tip, side) }, along: { x: out, y: 0, z: 0 }, from: actingEvent(`drawn${n}`), to: actingEvent(`cut${n}`), minimum: 1.15, per: HAND_BREADTHS },
        { type: "last", from: actingEvent(`drawn${n}`), to: actingEvent(`cut${n}`), minimum: slash - CLOCK, maximum: slash + CLOCK },
        actingPast(sided(tip, side), "ahead", "throat", actingDuring(`drawn${n}`, `cut${n}`), 0.005),
      ]),
      still(side, "drawn1"),
    ]);
  });
}

function timeOut(): IMotionFeatureCase {
  return actingCase("gesture-time-out", Emblem.timeOut({ topHand: "left", approach: 0.4, hold: 1, retract: 0.4 }), [
    actingMeets("middleTipRight", "palmLeft", STANDS),
    actingPast("handBackLeft", "above", "palmLeft", STANDS, 0.01),
    actingPast("middleTipRight", "above", "wristRight", STANDS, { minimum: 1.35, per: HAND_BREADTHS }),
    // The top hand lies level.
    { type: "past", point: { type: "region", region: "middleTipLeft" }, of: { type: "region", region: "wristLeft" }, along: { x: 0, y: 1, z: 0 }, during: STANDS, minimum: -0.55, maximum: 0.55, per: HAND_BREADTHS },
  ]);
}

function moneyRub(): IMotionFeatureCase {
  return actingCase("gesture-money-rub", Emblem.moneyRub({ ...Emblem.MONEY_RUB, side: "right", approach: 0.4 }), [
    actingOrder(...Array.from({ length: Emblem.MONEY_RUB.passes }, (_, i) => `rub${i + 1}`)),
    ...["rub1", "rub3", "rub7"].map((event) => actingMeets("thumbPadRight", "indexPadRight", actingAt(event))),
    ...["rub2", "rub4", "rub8"].map((event) => actingMeets("thumbPadRight", "middlePadRight", actingAt(event))),
    actingRises("palmRight", "start", "rub1", { minimum: 1.15, per: HAND_BREADTHS }), still("right", "rub1"),
  ]);
}

function still(side: AutoMovieHumanSide, event: string = "stroke"): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", event, { maximum: 0.65, per: HAND_BREADTHS });
}

/** While the sign stands. */
const STANDS: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");

/** Seconds a clock reading may differ by. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE_ATTITUDE: ATTITUDE } = AutoMovieGeometryFilmToleranceOperations;
