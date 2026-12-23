import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieBone } from "../skeleton/IAutoMovieBone";

/**
 * Pose-independent hierarchy index for a skeleton's forward-kinematics walk.
 *
 * `indexSkeletonTopology` builds it. Build it once when resolving many poses
 * against the same skeleton, then pass it into {@link resolvePose} and
 * its bone reach. The index holds the skeleton's own bone objects
 * and is not updated when the skeleton changes, so the default call path
 * rebuilds it from the current skeleton object and a caller that mutates
 * `skeleton.bones` must rebuild it too.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieSkeletonTopology {
  /** The bones without a parent, in declaration order. */
  readonly roots: readonly IAutoMovieBone[];

  /**
   * Each bone's children in declaration order, by the parent's fixed index
   * (`AutoMovieGeometryBoneIndex`); undefined for a bone without children.
   */
  readonly children: readonly (readonly IAutoMovieBone[] | undefined)[];

  /** The bones the walk from the roots reaches, in the order of the walk. */
  readonly reachableBones: readonly AutoMovieHumanoidBone[];
}
