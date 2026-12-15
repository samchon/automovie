import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieProjectileFirstContact } from "./IAutoMovieProjectileFirstContact";

/**
 * A placed shape's actual pose and optional continuous motion knowledge.
 *
 * Both readers use seconds since the supplied projectile's launch. The pose
 * path gives the unchanged shape's parent translation in world metres and a
 * unit parent-to-world orientation. The bounded shape builder admits finite
 * samples and normalizes rotations within the rigid-pose norm tolerance. The
 * motion declaration describes this same physical path.
 */
export interface IAutoMovieProjectileFirstContactContinuousPose {
  /**
   * Read the actual parent pose at this launch-relative second. Both the
   * ordinary scalar/nearest queries and the clearance witness use this pose.
   */
  at(t: number): IAutoMovieRigidTransform;

  /**
   * Give a continuous bound for a prefix starting at from and ending by to.
   * Only the resolved initial pair can request this bound. Return undefined
   * when the continuous motion is unknown. A malformed bound raises
   * RangeError and callback errors propagate.
   */
  bound(
    start: number,
    end: number,
  ): IAutoMovieProjectileFirstContact.IMotionBound | undefined;
}
