import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A prop site seated on a measured surface of its wearer.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionMateContact {
  readonly type: "contact";
  readonly wearer: string;
  /** The region must be carried by this bone. */
  readonly bone: AutoMovieHumanoidBone;
  readonly region: AutoMovieHumanoidRegion;
  /** Outward prop site facing against the region normal. */
  readonly site: string;
  /**
   * Add the position in bone metres to the region point. Rotate the site's
   * X direction by this quaternion to specify the tangent orientation.
   */
  readonly offset: IAutoMovieRigidTransform;
}
