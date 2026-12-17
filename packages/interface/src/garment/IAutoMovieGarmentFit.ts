/** A sewn garment on its support, at rest or within a movement. */
export interface IAutoMovieGarmentFit {
  /** World `XYZ` metres per physical particle of the cut's topology. */
  readonly positions: Float64Array;

  /** Largest extension per metre of flat cloth in any direction. */
  readonly extension: number;

  /** World `XYZ` metres per second in the same order. Absent for a garment at rest. */
  readonly velocity?: Float64Array;
}
