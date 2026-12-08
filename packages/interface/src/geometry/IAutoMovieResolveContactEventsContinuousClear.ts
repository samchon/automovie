/** Strict clearance at every owned second. */
export interface IAutoMovieResolveContactEventsContinuousClear {
  /** Marks a completed proof. */
  readonly success: true;

  /** Discriminates clearance. */
  readonly type: "clear";
}
