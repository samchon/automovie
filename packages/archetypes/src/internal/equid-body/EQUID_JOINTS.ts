import { DOG_JOINTS } from "../quadruped-anatomy/DOG_JOINTS";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { EQUID_JOINT_ANGLES } from "./EQUID_JOINT_ANGLES";

/**
 * What each joint of an equid allows. The six joints of `EQUID_JOINT_ANGLES` were
 * measured on horses, and so were the ears, the lip and the stifle's turn aside,
 * which `DOG_JOINTS` tells of. The others borrow a dog's.
 */
export const EQUID_JOINTS: QuadrupedJoints = bendQuadrupedJoints(
  DOG_JOINTS,
  EQUID_JOINT_ANGLES,
);
