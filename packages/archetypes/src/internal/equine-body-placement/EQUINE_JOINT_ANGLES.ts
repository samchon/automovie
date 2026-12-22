import type { IQuadrupedJointAngles } from "../quadruped-anatomy/IQuadrupedJointAngles";

/**
 * An equid's six distal limb joints, included angles in degrees. Each bound is
 * the studies' envelope two standard deviations past their means, as `mean
 * (deviation)`:
 *
 * - Forelimb of 9 sound endurance horses, handlers' passive mobilization, skin
 *   marker video (doi 10.3389/fvets.2021.752375, Table 3): elbow dorsal angle,
 *   flexion 58.1 (8.2), extension 129.8 (9.4); carpus palmar angle, flexion
 *   30.6 (4.9); fetlock palmar angle, flexion 120.4 (7.7).
 * - Hindlimb of 8 to 9 sound Arabian endurance horses, the same method (doi
 *   10.3389/fvets.2021.761500, Table 3): stifle caudal angle, flexion 79.9
 *   (12.7), extension 141.4 (11.5); tarsus dorsal angle, flexion 44.9 (4.7);
 *   fetlock plantar angle, flexion 89.5 (7.1).
 * - 17 sedated light horses, goniometry (doi 10.3415/VCOT-15-11-0182, Table 1):
 *   flexion of the carpus 31 (4), fore fetlock 120 (4), tarsus 40 (7) and hind
 *   fetlock 95 (5).
 *
 * The other extensions were measured standing under full weight. A loaded joint
 * extends past its standing angle and no table measures how far, so they are
 * left out.
 */
export const EQUINE_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  elbow: { side: "cranial", flexion: 58.1 - 2 * 8.2, extension: 129.8 + 2 * 9.4 },
  carpus: { side: "caudal", flexion: 30.6 - 2 * 4.9 },
  foreFetlock: { side: "caudal", flexion: 120.4 - 2 * 7.7 },
  stifle: { side: "caudal", flexion: 79.9 - 2 * 12.7, extension: 141.4 + 2 * 11.5 },
  tarsus: { side: "cranial", flexion: 40 - 2 * 7 },
  hindFetlock: { side: "caudal", flexion: 89.5 - 2 * 7.1 },
};
