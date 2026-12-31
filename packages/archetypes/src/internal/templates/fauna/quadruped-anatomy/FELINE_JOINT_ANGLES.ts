import type { IQuadrupedJointAngles } from "./IQuadrupedJointAngles";

/**
 * An adult cat's shoulder, elbow, carpus, stifle and tarsus, included angles in
 * degrees.
 *
 * Normal goniometry of cats without joint disease, sedated and awake readings
 * averaged, as mean (95 % interval of the mean):
 *
 * - Shoulder: flexion 32 (31 to 32), extension 165 (162 to 168)
 * - Carpus: flexion 22 (21 to 23), extension 198 (196 to 199)
 * - Elbow: flexion 22 (22 to 23), extension 164 (162 to 165)
 * - Stifle: flexion 24 (24 to 25), extension 164 (163 to 165)
 * - Tarsus: flexion 21.5 (21 to 22), extension 167.5 (166 to 170)
 *
 * Each bound is the outer end of its interval. The table prints no spread
 * between cats, so a single cat may bend or stretch a little further.
 *
 * The same table measures the hip, 33 to 165, from the line between the tuber
 * sacrale and the tuber ischiadicum. The rig has no bar along the pelvis to read
 * that against. No goniometry of a cat's fetlocks was found: the study of 100
 * cats (doi 10.1186/1746-6148-8-10) leaves the joints of the paw out. Both keep
 * the dog's range.
 *
 * @reference [Royal Canin Academy, Diagnostic methods of feline osteoarthritis](https://academy.royalcanin.com/en/veterinary/early-diagnosis-of-feline-osteoarthritis):
 *   Table 1 feline joint range of motion.
 */
export const FELINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  shoulder: { side: "caudal", flexion: 31, extension: 168 },
  elbow: { side: "cranial", flexion: 22, extension: 165 },
  carpus: { side: "caudal", flexion: 21, extension: 199 },
  stifle: { side: "caudal", flexion: 24, extension: 165 },
  tarsus: { side: "cranial", flexion: 21, extension: 170 },
};
