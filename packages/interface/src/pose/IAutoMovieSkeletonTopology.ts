import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieBone } from "../skeleton/IAutoMovieBone";

/**
 * Pose-independent hierarchy index for a skeleton's forward-kinematics walk.
 *
 * `indexSkeletonTopology` builds it. Build it once when resolving many poses
 * against the same skeleton, then pass it into {@link resolvePose} and
 * {@link reachableBoneNames}. The index holds the skeleton's own bone objects
 * and is not updated when the skeleton changes, so the default call path
 * rebuilds it from the current skeleton object and a caller that mutates
 * `skeleton.bones` must rebuild it too.
 */
export interface IAutoMovieSkeletonTopology {
  /** The bones without a parent, in declaration order. */
  readonly roots: readonly IAutoMovieBone[];

  /**
   * Each bone's children in declaration order, by the parent's fixed index
   * (`AutoMovieEngineBoneIndex`); undefined for a bone without children.
   */
  readonly children: readonly (readonly IAutoMovieBone[] | undefined)[];

  /** The bones the walk from the roots reaches, in the order of the walk. */
  readonly reachableBones: readonly AutoMovieHumanoidBone[];
}
