import { DOG_JOINTS } from "../quadruped-anatomy/DOG_JOINTS";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { EQUID_JOINT_ANGLES } from "./EQUID_JOINT_ANGLES";

const bent: QuadrupedJoints = bendQuadrupedJoints(
  DOG_JOINTS,
  EQUID_JOINT_ANGLES,
);

/**
 * What each joint of an equid allows. The six joints of `EQUID_JOINT_ANGLES` were
 * measured on horses, and so were the ears, the lip and the stifle's turn aside,
 * which `DOG_JOINTS` tells of. The others borrow a dog's.
 *
 * The fore pastern also turns aside, as its one joint stands for fetlock, pastern and
 * coffin joint. A wedge of 12 degrees under either side of the foot turned the coffin
 * joint aside by 5.6 (0.8) degrees in four loaded forelimbs (Chateau et al. 2002, doi
 * 10.1051/vetres:2002023, as its abstract tells). A steeper wedge may turn it further.
 * No measurement of the hind digit was found, so that one stays in its plane.
 */
export const EQUID_JOINTS: QuadrupedJoints = {
  ...bent,
  foreFetlock: { ...bent.foreFetlock, abduction: { least: -5.6, most: 5.6 } },
};
