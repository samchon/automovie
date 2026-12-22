/** Data and callback contracts shared by the ConicArcField operations. */
export namespace IAutoMovieConicArcField {
  /** Cartesian point and increasing-polar unit tangent in one quarter chart. */
  export interface IGeometry<T> {
    /** Cartesian point, in the selected quarter chart. */
    point: readonly [T, T];

    /** Unit tangent in increasing original polar direction. */
    tangent: readonly [T, T];
  }
}
