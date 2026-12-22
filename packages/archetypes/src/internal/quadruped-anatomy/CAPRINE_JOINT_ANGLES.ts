import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * An adult goat's elbow, carpus, stifle and tarsus, included angles in degrees.
 * An ox and a deer bend by them too: no goniometry of a deer or a grown ox was
 * found, and the goat is the nearest measured ruminant. They are not measured
 * on either.
 *
 * Passive goniometry of 15 healthy three-year-old Saanen goats, standing, as
 * mean (standard deviation):
 *
 * - Elbow: flexion 26.4 (7.76), extension 148.07 (14.59)
 * - Carpus: flexion 21.43 (3.67), extension 167.73 (10.84)
 * - Stifle: flexion 28.23 (5.65), extension 149.07 (18.46)
 * - Tarsus: flexion 27.33 (7.71), extension 162.27 (11.87)
 *
 * Each bound is two standard deviations past the mean, as the equine tables'.
 *
 * @reference Santos et al. 2017, "Goniometric study of young and adult Saanen
 *   goats", Semina: Ciencias Agrarias 38(5):3077-3084, Table 1,
 *   doi 10.5433/1679-0359.2017v38n5p3077
 */
export const CAPRINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  elbow: { side: "cranial", flexion: 26.4 - 2 * 7.76, extension: 148.07 + 2 * 14.59 },
  carpus: { side: "caudal", flexion: 21.43 - 2 * 3.67, extension: 167.73 + 2 * 10.84 },
  stifle: { side: "caudal", flexion: 28.23 - 2 * 5.65, extension: 149.07 + 2 * 18.46 },
  tarsus: { side: "cranial", flexion: 27.33 - 2 * 7.71, extension: 162.27 + 2 * 11.87 },
};
