import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * Slots that carry the joints of a body that is no person.
 *
 * Only slots without a human rest calibration are here, so an angle turns a
 * joint about its plain axes. The names mean nothing for the body: a function
 * that reads a meaning from them fails the tests of the horse and the machine.
 *
 * @todo The pose engine places only joints named after a human's. Once a rig's
 * joints are resolved by the identifiers it declares, each body names its own
 * joints and this list goes.
 */
export const TEST_BODY_SLOTS: readonly AutoMovieHumanoidBone[] = [
  "rightLittleDistal", "jaw", "rightThumbProximal", "leftToes", "rightRingProximal", "leftEye",
  "rightIndexDistal", "rightHand", "rightMiddleProximal", "neck", "rightLittleProximal", "upperChest",
  "rightRingDistal", "rightEye", "rightThumbDistal", "leftFoot", "rightIndexProximal", "head",
  "rightMiddleDistal", "spine", "rightLittleIntermediate", "leftUpperLeg", "rightRingIntermediate", "chest",
];
