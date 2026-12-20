/** Signed projections from the model origin in metres. */
export interface IAutoMovieModelExtentSample {
  readonly type: "extent";
  /** Lowest projection along the requested unit direction. */
  readonly min: number;
  /** Highest projection along the requested unit direction. */
  readonly max: number;
}
