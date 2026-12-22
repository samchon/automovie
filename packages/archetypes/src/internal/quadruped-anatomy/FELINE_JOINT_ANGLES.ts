import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * An adult cat's elbow, carpus, stifle and tarsus, included angles in degrees.
 *
 * Normal goniometry of cats without joint disease, sedated and awake readings
 * averaged, as mean (95 % interval of the mean):
 *
 * - Carpus: flexion 22 (21 to 23), extension 198 (196 to 199)
 * - Elbow: flexion 22 (22 to 23), extension 164 (162 to 165)
 * - Stifle: flexion 24 (24 to 25), extension 164 (163 to 165)
 * - Tarsus: flexion 21.5 (21 to 22), extension 167.5 (166 to 170)
 *
 * Each bound is the outer end of its interval. The table prints no spread
 * between cats, so a single cat may bend or stretch a little further.
 *
 * @reference Royal Canin Academy, "Diagnostic methods of feline osteoarthritis",
 *   Table 1,
 *   https://academy.royalcanin.com/en/veterinary/early-diagnosis-of-feline-osteoarthritis
 */
export const FELINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  elbow: { side: "cranial", flexion: 22, extension: 165 },
  carpus: { side: "caudal", flexion: 21, extension: 199 },
  stifle: { side: "caudal", flexion: 24, extension: 165 },
  tarsus: { side: "cranial", flexion: 21, extension: 170 },
};
