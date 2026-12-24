import { DOG_JOINTS } from "../quadruped-anatomy/DOG_JOINTS";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import { bendQuadrupedJoints } from "../quadruped-anatomy/bendQuadrupedJoints";
import { EQUINE_JOINT_ANGLES } from "./EQUINE_JOINT_ANGLES";

/**
 * What each joint of an equid allows. The six joints of `EQUINE_JOINT_ANGLES` were
 * measured on horses, and so were the ears, the lip and the stifle's turn aside,
 * which `DOG_JOINTS` tells of. The others borrow a dog's.
 */
export const EQUINE_JOINTS: QuadrupedJoints = bendQuadrupedJoints(
  DOG_JOINTS,
  EQUINE_JOINT_ANGLES,
);
