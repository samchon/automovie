import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import { AutoMovieMotionHumanSignLanguage as Sign } from "../../../templates/expression/expressive/AutoMovieMotionHumanSignLanguage";
import { HAND_BREADTHS, HANDS } from "../internal/bodyLengths";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast, actingSeatedCase,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { FILM_SITE_ATTITUDE: ATTITUDE } = AutoMovieGeometryFilmToleranceOperations;

/** Palms that face each other in front of the chest. */
const FACING: Sign.ISignPose = {
  handshape: "saluteFlat",
  location: { out: 0.6, up: -0.15, ahead: 1.1, fingers: { x: 0, y: 0.4, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
};

/** Shapes, places and movements of signs, with no claim to say anything. */
export function signFeatures(): readonly IMotionFeatureCase[] {
  return [standing(), seated()];
}

/** The head has turned from where it was as a sign began by these degrees, a share of the way through the sign. */
function said(sign: string, share: number, axis: "flexion" | "twist", degrees: number): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return {
    type: "bend", bone: "head", axis, since: actingEvent(sign), minimum: degrees - slack, maximum: degrees + slack,
    during: { type: "at", instants: [{ type: "share", from: actingEvent(sign), to: actingEvent(`${sign}Leave`), share }] },
  };
}

/** Both hands go round, one goes from the chin ahead, and one taps on the other. */
function standing(): IMotionFeatureCase {
  return actingCase("sign-phrase-standing", Sign.signPhrase({
    dominantHand: "right",
    beats: [
      {
        duration: 0.5, approach: 0.7, repeat: { count: 1, cycle: 0.8 }, nonDominant: "mirror", headCue: "nod",
        dominant: { ...FACING, movement: { type: "circle", radius: 0.25, turns: 1 } },
      },
      {
        duration: 0.4, approach: 0.5, headCue: "chinUp",
        dominant: {
          handshape: "saluteFlat", location: { touch: "chin" }, surface: "middlePad",
          movement: { type: "arc", seconds: 0.5, to: { out: 0.2, up: 0, ahead: 1.4, fingers: { x: 0, y: 0.4, z: 1 }, palm: { x: 0, y: 1, z: 0 } } },
        },
      },
      {
        duration: 0.6, approach: 0.5, repeat: { count: 2, cycle: 0.35 }, nonDominant: "baseHand", headCue: "shake",
        roleShift: { yaw: 15, lean: { degrees: 5, azimuth: 90 } },
        dominant: { handshape: "count1", location: { touch: "otherPalm" }, surface: "indexTip", movement: { type: "tap" } },
      },
    ],
    retract: 0.7,
  }), [
    actingOrder("sign1", "sign1End", "sign1Leave", "sign2", "sign2Over", "sign2To", "sign2ToLeave", "sign3", "sign3End", "sign3Leave"),
    // The palms are apart on either side of the breastbone, and in front of it.
    actingApart("palmLeft", "palmRight", actingAt("sign1", "sign1Leave"), { minimum: 1.35, per: HAND_BREADTHS }),
    actingPast("wristRight", "ahead", "sternum", actingDuring("sign1", "sign1Leave")),
    actingPast("wristLeft", "ahead", "sternum", actingDuring("sign1", "sign1Leave")),
    actingMeets("middlePadRight", "chin", actingAt("sign2")),
    actingMoves("middlePadRight", "sign2", "sign2To", { minimum: 0.8, per: HANDS }),
    actingMeets("indexTipRight", "palmLeft", actingAt("sign3", "sign3End")),
    // The palm goes round once in its own plane, which looks to the side.
    {
      type: "circles", point: { type: "region", region: "palmRight" }, along: { x: 1, y: 0, z: 0 }, count: 1,
      during: actingDuring("sign1", "sign1End"),
    },
    // Two nods go with the first sign, a raised chin with the second and two shakes with the third.
    said("sign1", 1 / 4, "flexion", Sign.SIGNING.nod.head), said("sign1", 1 / 2, "flexion", 0),
    said("sign1", 3 / 4, "flexion", Sign.SIGNING.nod.head),
    actingBends("head", "flexion", "sign2", -Sign.SIGNING.chinUp.head),
    said("sign3", 1 / 8, "twist", Sign.SIGNING.shake.head), said("sign3", 3 / 8, "twist", -Sign.SIGNING.shake.head),
    said("sign3", 5 / 8, "twist", Sign.SIGNING.shake.head),
    // The hands are back where they were.
    actingMoves("palmRight", "start", "end", { maximum: 0.3, per: HAND_BREADTHS }), actingMoves("palmLeft", "start", "end", { maximum: 0.3, per: HAND_BREADTHS }),
    { type: "end", base: "standing" },
  ]);
}

/** One hand turns over and back while the head tilts and the shoulders go up. */
function seated(): IMotionFeatureCase {
  return actingSeatedCase("sign-phrase-seated", Sign.signPhrase({
    dominantHand: "left",
    beats: [{
      duration: 0.5, approach: 0.7, repeat: { count: 2, cycle: 0.5 }, headCue: "tiltLeft", shrug: true,
      dominant: {
        ...FACING, handshape: "count5",
        movement: { type: "oscillation", to: { out: 0.6, up: -0.15, ahead: 1.1, fingers: { x: 0, y: 0.4, z: 1 }, palm: { x: 0, y: 1, z: 0 } } },
      },
    }],
  }), [
    actingOrder("sign1", "sign1End", "sign1Leave"),
    actingPast("wristLeft", "ahead", "sternum", actingDuring("sign1", "sign1Leave")),
    actingBends("leftShoulder", "abduction", "sign1", Sign.SIGNING.shrug),
    // The head lies over to the left while the sign lasts.
    actingPast("crown", "left", "chin", actingAt("sign1", "sign1Leave"), { minimum: 0.25, per: HAND_BREADTHS }),
    // The palm turns up and back twice.
    ...[1, 3].map((quarter): IMotionFeaturePromise => ({
      type: "faces", point: { type: "region", region: "palmLeft" }, toward: { x: 0, y: 1, z: 0 }, maximum: ATTITUDE,
      during: { type: "at", instants: [{ type: "share", from: actingEvent("sign1"), to: actingEvent("sign1End"), share: quarter / 4 }] },
    })),
    {
      type: "faces", point: { type: "region", region: "palmLeft" }, toward: { x: 0, y: 1, z: 0 }, minimum: 90 - ATTITUDE,
      during: actingAt("sign1", "sign1End"),
    },
    { type: "end", base: "seated" },
  ]);
}
