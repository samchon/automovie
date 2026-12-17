/** A sewn garment at rest on its support. */
export interface IAutoMovieGarmentFit {
  /** World `XYZ` metres per physical particle of the cut's topology. */
  readonly positions: Float64Array;

  /** Largest extension per metre of flat cloth in any direction. */
  readonly extension: number;
}
