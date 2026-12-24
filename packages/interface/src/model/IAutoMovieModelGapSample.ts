/**
 * The minimum separation. Where it is known only between two bounds, an error states them
 * and this is their middle.
 */
export interface IAutoMovieModelGapSample {
  readonly type: "gap";
  /**
   * Zero for contact or overlap.
   *
   * @minimum 0
   */
  readonly metres: number;
}
