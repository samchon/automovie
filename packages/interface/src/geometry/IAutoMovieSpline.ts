/** Caller-owned derivative and scratch buffers for the tension spline kernel. */
export namespace IAutoMovieSpline {
  /** Writable destination with one second derivative per fitted spline knot. */
  export interface IFitM {
    /** Second derivative at the knot of this index. */
    [index: number]: number;
  }

  /**
   * Caller-owned writable workspace of at least 7n + 17 scalars for fitting n
   * knots.
   */
  export interface IFitScratch {
    /** Workspace scalar the kernel overwrites. */
    [index: number]: number;
  }
}
