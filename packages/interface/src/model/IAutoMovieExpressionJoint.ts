import type { AutoMovieFacialControlChannel } from "../expression/AutoMovieFacialControlChannel";
import type { IAutoMovieJointMotion } from "../pose/IAutoMovieJointMotion";

/**
 * Moves a joint by the weight of a channel of the face, for a channel that a joint
 * carries, such as `jawOpen` on the jaw or `tongueTipUp` on the tip of the tongue.
 *
 * At weight `w` the joint moves by `w` times the motion, summed with the
 * pose's own articulation and the other channels on the joint and clamped to
 * the joint's constraint, before the pose is placed. A shape the motion leaves
 * is a corrective driven by the
 * joint's angle, so the face is the same whether a pose or the channel moved
 * the joint. The channel keeps its weight for a morph target of the same
 * name, which carries what the joint cannot, such as a bone's slide.
 */
export interface IAutoMovieExpressionJoint extends IAutoMovieJointMotion {
  /** Channel of the face whose weight moves the joint. */
  channel: AutoMovieFacialControlChannel;
}
