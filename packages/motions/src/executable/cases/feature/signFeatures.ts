import { AutoMovieMotionHumanSignLanguage as Sign } from "../../../templates/expression/expressive/AutoMovieMotionHumanSignLanguage";
import { actingApart, actingAt, actingBends, actingCase, actingDuring, actingMeets, actingMoves, actingOrder, actingPast, actingSeatedCase } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/** Palms that face each other in front of the chest. */
const FACING: Sign.ISignPose = {
  handshape: "saluteFlat",
  location: { out: 0.6, up: -0.15, ahead: 1.1, fingers: { x: 0, y: 0.4, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
};

/** Shapes, places and movements of signs, with no claim to say anything. None has been played yet. */
export function signFeatures(): readonly IMotionFeatureCase[] {
  return [standing(), seated()];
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
    actingApart("palmLeft", "palmRight", actingAt("sign1", "sign1Leave"), { minimum: 0.12 }),
    actingPast("wristRight", "ahead", "sternum", actingDuring("sign1", "sign1Leave")),
    actingPast("wristLeft", "ahead", "sternum", actingDuring("sign1", "sign1Leave")),
    actingMeets("middlePadRight", "chin", actingAt("sign2")),
    actingMoves("middlePadRight", "sign2", "sign2To", { minimum: 0.15 }),
    actingMeets("indexTipRight", "palmLeft", actingAt("sign3", "sign3End")),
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
    { type: "end", base: "seated" },
  ]);
}
