import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";

/**
 * The two bone-local articulation deltas
 * `AutoMovieGeometryKinematicsChains.prepareTwoBoneChainArticulation` produces.
 *
 * Apply `upper` on the chain-root joint and `lower` on the mid joint; each is
 * multiplied after the bone's rest rotation, as `resolvePose` composes
 * articulation. The caller lowers them into clinical angles with its own axes
 * and rest frames.
 * `AutoMovieGeometryChainPlant.prepareSolvePreparedChainPlant`, which
 * `prepareFitChainToTarget` runs for planted legs, applies it to hips and
 * knees.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replaces
 *   this type.
 */
export interface IAutoMovieTwoBoneArticulation {
  /**
   * Bone-local articulation delta for the chain-root joint, such as a hip or
   * shoulder.
   */
  upper: IAutoMovieQuaternion;

  /** Bone-local articulation delta for the mid joint, such as a knee or elbow. */
  lower: IAutoMovieQuaternion;
}
