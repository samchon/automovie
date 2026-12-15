import type { AutoMovieQuaternionTuple } from "../geometry/primitive/AutoMovieQuaternionTuple";
import type { AutoMovieVector3Tuple } from "../geometry/primitive/AutoMovieVector3Tuple";

/**
 * An absolute rig transform in the parent frame, without scale, supplied as a
 * borrowed tuple view to `applyRigLocals`.
 *
 * It replaces the previous local pose rather than applying a rest-pose delta.
 * The adapter requires exact tuple lengths and a squared quaternion norm within
 * `1e-6` of one before mutating any bone, and writes unit scale. Read-only
 * access does not freeze the producer's arrays, which must stay stable during
 * the call.
 */
export interface IAutoMovieRigLocalTransform {
  /** Translation in metres, expressed in the parent frame. */
  readonly translation: Readonly<AutoMovieVector3Tuple>;

  /** Unit quaternion in x-y-z-w order, expressed in the parent frame. */
  readonly rotation: Readonly<AutoMovieQuaternionTuple>;
}
