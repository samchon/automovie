import type { IAutoMovieJointMotion } from "../pose/IAutoMovieJointMotion";

/**
 * Moves a joint by the weight of a channel, for a channel that a joint carries, such
 * as an opening on a jaw or a gaze on an eye.
 *
 * At weight `w` the joint moves by `w` times the motion, summed with the
 * pose's own articulation and the other channels on the joint and clamped to
 * the joint's constraint, before the pose is placed. A shape the motion leaves
 * is a corrective driven by the joint's angle, so the face is the same whether a pose or the channel moved
 * the joint. The channel keeps its weight for a morph target of the same
 * name, which carries what the joint cannot, such as a bone's slide.
 */
export interface IAutoMovieExpressionJoint extends IAutoMovieJointMotion {
  /** Name of the channel whose weight moves the joint. */
  channel: string;
}
