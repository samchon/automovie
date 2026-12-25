/**
 * A simplex of the cores' difference in fixed arrays.
 *
 * Up to four points are packed as x, y, z in `points`. As in JoltPhysics 7f019b7
 * (`Jolt/Geometry/GJKClosestPoint.h`), an iteration allocates nothing.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): a simplex in fixed
 * arrays
 */
export interface IGjkSimplex {
  points: Float64Array;
  count: number;

  /**
   * The last reduction's point nearest the origin.
   *
   * `kept` lists the slots of the feature it lies on, in simplex order, and
   * `weights` their shares of the point.
   */
  closestX: number;
  closestY: number;
  closestZ: number;
  kept: Int8Array;
  keptCount: number;
  weights: Float64Array;

  /** Staging for a cut and for the best face of a tetrahedron. */
  staged: Float64Array;
  bestKept: Int8Array;
  bestWeights: Float64Array;
}
