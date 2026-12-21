/** Rest convex-hull topology reused across mesh deformations without rerunning Quickhull. */
export interface IDeformedConvexHull {
  /** Length `3 * T` triangle vertex indices defining the hull faces. */
  readonly hullTriangles: Int32Array;

  /** Length `U` unique vertex indices referenced by `hullTriangles`. */
  readonly hullVertexIndices: Int32Array;
}
