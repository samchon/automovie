import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
 * The other extensions were measured standing, which a loaded joint passes at
 * speed. They are two standard deviations past the greatest mean of walk, trot
 * and canter on land (Back et al., collected in doi 10.3390/s23218832, Tables A2
 * and A3), reached in the trailing limb at the canter: carpus 186.7 (3.6), fore
 * fetlock 242.4 (4.7), tarsus 173.0 (3.0) and hind fetlock 240.6 (3.8). The fore
 * fetlock's 253.9 at the trot is left out, as it disagrees with that column's
 * own flexion and range, which add to 239.3. A gallop may extend them further.
 */
export const EQUID_JOINT_ANGLES: Readonly<IQuadrupedJointAngles> = {
  elbow: {
    side: "cranial",
    flexion: difference<never>(58.1, scaled(2, 8.2)),
    extension: sum<never>(129.8, scaled(2, 9.4)),
  },
  carpus: {
    side: "caudal",
    flexion: difference<never>(30.6, scaled(2, 4.9)),
    extension: sum<never>(186.7, scaled(2, 3.6)),
  },
  foreFetlock: {
    side: "caudal",
    flexion: difference<never>(120.4, scaled(2, 7.7)),
    extension: sum<never>(242.4, scaled(2, 4.7)),
  },
  stifle: {
    side: "caudal",
    flexion: difference<never>(79.9, scaled(2, 12.7)),
    extension: sum<never>(141.4, scaled(2, 11.5)),
  },
  tarsus: { side: "cranial", flexion: difference<never>(40, scaled(2, 7)), extension: sum<never>(173, scaled(2, 3)) },
  hindFetlock: {
    side: "caudal",
    flexion: difference<never>(89.5, scaled(2, 7.1)),
    extension: sum<never>(240.6, scaled(2, 3.8)),
  },
};
