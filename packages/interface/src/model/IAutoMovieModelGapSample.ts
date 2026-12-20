/** A proved minimum separation. Uncertain clearance refuses the read. */
export interface IAutoMovieModelGapSample {
  readonly type: "gap";
  /**
   * Zero for contact or overlap.
   *
   * @minimum 0
   */
  readonly metres: number;
}
