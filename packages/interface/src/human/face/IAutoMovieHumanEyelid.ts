/** Lid margin rules. */
export namespace IAutoMovieHumanEyelid {
  /** Lid margin constants, millimetres. */
  export interface IRule {
    /** Depth behind the margin over which the conjunctival return fades out. */
    band: number;
    /** Projected outward displacement of the anterior edge from the posterior edge. */
    offset: number;
    /** Clearance between the posterior edges of two closed lids. */
    gap: number;
  }
}
