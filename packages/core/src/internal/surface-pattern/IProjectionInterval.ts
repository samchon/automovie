/*
 * The extreme projections of a polygon in metres on a unit axis.
 */
export interface IProjectionInterval {
  /*
   * Smallest projected coordinate.
   */
  readonly min: number;

  /*
   * Largest projected coordinate.
   */
  readonly max: number;
}
