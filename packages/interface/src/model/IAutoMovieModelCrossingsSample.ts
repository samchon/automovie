/** Segment hits summed over the selected part meshes. */
export interface IAutoMovieModelCrossingsSample {
  readonly type: "crossings";
  /**
   * Number of intersections, independent of triangle order.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly count: number;
}
