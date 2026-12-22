import type { IDeformedConvexHull } from "./IDeformedConvexHull";

/** Inputs for evaluating exact signed distances to a deformed 3D convex hull. */
export interface IDeformedConvexHullSdfInput {
  readonly hull: IDeformedConvexHull;

  /** Length `3 * V` deformed mesh vertex positions in metres. */
  readonly vertices: Float64Array | Float32Array;

  /** Length `3 * Q` query point positions in metres. */
  readonly queryPoints: Float64Array | Float32Array;

  /** Optional caller-owned length-`Q` output buffer to avoid allocation. */
  readonly outDistances?: Float64Array;
}
