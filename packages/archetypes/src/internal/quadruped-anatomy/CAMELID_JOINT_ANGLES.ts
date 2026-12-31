import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * A camelid's shoulder and six distal limb joints, included angles in degrees. A
 * camel bends by them: no goniometry of a camel's full flexion was found, and
 * llamas and alpacas are its nearest measured relatives. They are not measured on
 * a camel.
 *
 * Maximum passive flexion of 6 alpacas and 6 llamas, as mean (standard
 * deviation) of each:
 *
 * - Shoulder: 67.313 (4.8223) and 68.625 (7.8186)
 * - Elbow: 33.542 (5.5456) and 35.854 (4.8666)
 * - Carpus: 26.667 (2.4234) and 26.125 (0.9682)
 * - Fore fetlock: 82.104 (11.136) and 82.125 (15.154)
 * - Stifle: 48.167 (5.5236) and 47.25 (10.815)
 * - Tarsus: 27.396 (1.368) and 27.792 (2.7348)
 * - Hind fetlock: 83.646 (7.1569) and 75.083 (10.755)
 *
 * Each bound is the lower of the two species' two standard deviations past the
 * mean. Extension was measured standing, which is not its end and falls short of
 * this rig's own standing posture. No other extension of a camelid was found, so
 * each is the goat's, the nearest measured ruminant, as an ox and a deer take it.
 * The goat's table leaves the fetlocks out. Theirs is the end of the dm_control
 * dog's range, 15 degrees past its rest of 201.4 in front and 225.4 behind.
 *
 * The hip was measured against the ilium, for which the rig has no bar, so it
 * keeps the dog's range.
 *
 * @reference [Walters 2015, Oregon State University](https://ir.library.oregonstate.edu/downloads/3b591b896):
 *   Tables 4 and 6, flexion and standing extension in the articulations of
 *   alpacas (Lama pacos) and llamas (Lama glama).
 */
export const CAMELID_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  shoulder: {
    side: "caudal",
    flexion: difference<never>(68.625, scaled(2, 7.8186)),
    extension: CAPRINE_JOINT_ANGLES.shoulder!.extension,
  },
  elbow: {
    side: "cranial",
    flexion: difference<never>(33.542, scaled(2, 5.5456)),
    extension: CAPRINE_JOINT_ANGLES.elbow.extension,
  },
  carpus: {
    side: "caudal",
    flexion: difference<never>(26.667, scaled(2, 2.4234)),
    extension: CAPRINE_JOINT_ANGLES.carpus.extension,
  },
  foreFetlock: {
    side: "caudal",
    flexion: difference<never>(82.125, scaled(2, 15.154)),
    extension: sum<never>(201.4, 15),
  },
  stifle: {
    side: "caudal",
    flexion: difference<never>(47.25, scaled(2, 10.815)),
    extension: CAPRINE_JOINT_ANGLES.stifle.extension,
  },
  tarsus: {
    side: "cranial",
    flexion: difference<never>(27.792, scaled(2, 2.7348)),
    extension: CAPRINE_JOINT_ANGLES.tarsus.extension,
  },
  hindFetlock: {
    side: "caudal",
    flexion: difference<never>(75.083, scaled(2, 10.755)),
    extension: sum<never>(225.4, 15),
  },
};
