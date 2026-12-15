import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * An entity at one instant: its model origin's world placement and the value
 * of each joint of its rig.
 *
 * `links` holds the rotation of each spherical joint from its rest, and
 * `travels` the value of each one-degree-of-freedom joint (degrees for a
 * revolute or continuous joint, metres for a prismatic one), both keyed by the
 * link the joint moves. A joint absent from both is at its rest, or at the
 * value its coupling gives.
 */
export interface IAutoMovieMotionPose<Link extends string = string> {
  /**
   * The model origin's world placement, metres: where a trajectory or a carrier
   * puts the entity. The root link sits at its rest offset from it (the
   * trunk's height above a quadruped's ground-level origin), as a skeleton's
   * root bone rests in its skeleton node's frame.
   */
  root: IAutoMovieRigidTransform;

  /**
   * Spherical joints' rotations from rest, by link. `Partial` is outermost so
   * an empty record is a pose of any rig, a generic one included.
   */
  links: Partial<Readonly<Record<Link, IAutoMovieQuaternion>>>;

  /** One-degree-of-freedom joints' values, by link. */
  travels: Partial<Readonly<Record<Link, number>>>;
}
