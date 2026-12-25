import type { IQuadrupedJointRanges } from "./IQuadrupedJointRanges";
import type { QuadrupedJoint } from "./QuadrupedJoint";

/**
 * What every joint of one kind of four-legged animal allows. A paired joint is
 * stated for the left side, and the right one mirrors it.
 */
export type QuadrupedJoints = Readonly<
  Record<QuadrupedJoint, Readonly<IQuadrupedJointRanges>>
>;
