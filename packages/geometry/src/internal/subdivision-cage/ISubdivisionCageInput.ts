import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Input specification for a procedural quad control cage with Catmull-Clark limit fitting. */
export interface ISubdivisionCageInput {
  readonly vertices: readonly AutoMovieVector3Tuple[];
  readonly faces: readonly (readonly [number, number, number, number])[];
  readonly parts: readonly string[];
  readonly owners: readonly number[];
  /** Optional explicit per-face owner indices (makes subdivided face & edge attribution invariant to quad rotation and vertex order). */
  readonly faceOwners?: readonly number[];
  readonly charts: readonly (readonly [number, number])[];
  /** Sharp crease edges (undirected cage vertex pairs). */
  readonly creases?: readonly (readonly [number, number])[];
  /** Pinned cage vertex indices (interpolated exactly on the limit surface). */
  readonly pinned?: readonly number[];
  /**
   * Optional desired limit-surface positions (one per cage vertex).
   * When supplied, cage control points are fitted iteratively so the Catmull-Clark
   * limit surface interpolates these measured positions within `tolerance`.
   */
  readonly targets?: readonly AutoMovieVector3Tuple[];
  /** Number of Catmull-Clark subdivision levels (default 2). */
  readonly levels?: number;
  /** Maximum limit-surface fitting iterations (default 30). */
  readonly maxIterations?: number;
  /** Convergence tolerance for limit-surface fitting in position units (default 5e-5). */
  readonly tolerance?: number;
  /** Project final subdivided vertices onto their exact Catmull-Clark limit positions (default false). */
  readonly projectToLimit?: boolean;
}
