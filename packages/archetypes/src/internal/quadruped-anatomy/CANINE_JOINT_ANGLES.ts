import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * A dog's elbow, carpus, stifle and tarsus, for every four-legged animal that is
 * not an equid.
 *
 * Passive goniometry of 20 non-sedated French Bulldogs, right and left limbs,
 * mean and standard deviation in degrees (Formenton et al. 2019, "Goniometric
 * Assessment in French Bulldogs", Front Vet Sci 6:424, CC BY):
 *
 * - Elbow: flexion 51 (13) and 49 (12), extension 174 (11) and 175 (9)
 * - Carpus: flexion 32 (7), extension 204 (8)
 * - Stifle: flexion 58 (8) and 59 (10), extension 172 (8) and 174 (8)
 * - Tarsus: flexion 40 (6) and 39 (7), extension 188 (7) and 188 (6)
 *
 * Each bound is both sides' envelope two standard deviations past the mean, as
 * the equine tables'. The flexion closes the same side as in a horse.
 */
export const CANINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  elbow: { side: "cranial", flexion: 51 - 2 * 13, extension: 174 + 2 * 11 },
  carpus: { side: "caudal", flexion: 32 - 2 * 7, extension: 204 + 2 * 8 },
  stifle: { side: "caudal", flexion: 59 - 2 * 10, extension: 174 + 2 * 8 },
  tarsus: { side: "cranial", flexion: 39 - 2 * 7, extension: 188 + 2 * 7 },
};
