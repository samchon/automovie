import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * An adult goat's shoulder, elbow, carpus, stifle and tarsus, included angles in
 * degrees.
 * An ox and a deer bend by them too: no goniometry of a deer or a grown ox was
 * found, and the goat is the nearest measured ruminant. They are not measured
 * on either.
 *
 * Passive goniometry of 15 healthy three-year-old Saanen goats, standing, as
 * mean (standard deviation):
 *
 * - Shoulder: flexion 62.50 (8.54), extension 137.00 (17.12)
 * - Elbow: flexion 26.4 (7.76), extension 148.07 (14.59)
 * - Carpus: flexion 21.43 (3.67), extension 167.73 (10.84)
 * - Stifle: flexion 28.23 (5.65), extension 149.07 (18.46)
 * - Tarsus: flexion 27.33 (7.71), extension 162.27 (11.87)
 *
 * Each bound is two standard deviations past the mean, as the horse tables'.
 *
 * The study's thigh, 25.2 to 128.73, is an angle to the pelvis, for which the rig
 * has no bar, and it leaves the fetlocks out. No goniometry of the fetlocks of a
 * grown ox or a deer was found, and the studies of sheep (doi
 * 10.3415/vcot-11-07-0098) and calves (doi 10.3415/vcot-13-04-0046) leave them
 * out too. Hip and fetlocks keep the dog's range.
 *
 * @reference [Santos et al. 2017](https://doi.org/10.5433/1679-0359.2017v38n5p3077):
 *   Table 1, goniometric study of young and adult Saanen goats, Semina:
 *   Ciencias Agrarias 38(5):3077-3084.
 */
export const CAPRINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  shoulder: {
    side: "caudal",
    flexion: difference<never>(62.5, scaled(2, 8.54)),
    extension: sum<never>(137, scaled(2, 17.12)),
  },
  elbow: {
    side: "cranial",
    flexion: difference<never>(26.4, scaled(2, 7.76)),
    extension: sum<never>(148.07, scaled(2, 14.59)),
  },
  carpus: {
    side: "caudal",
    flexion: difference<never>(21.43, scaled(2, 3.67)),
    extension: sum<never>(167.73, scaled(2, 10.84)),
  },
  stifle: {
    side: "caudal",
    flexion: difference<never>(28.23, scaled(2, 5.65)),
    extension: sum<never>(149.07, scaled(2, 18.46)),
  },
  tarsus: {
    side: "cranial",
    flexion: difference<never>(27.33, scaled(2, 7.71)),
    extension: sum<never>(162.27, scaled(2, 11.87)),
  },
};
