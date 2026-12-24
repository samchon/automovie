/** An oriented open boundary cycle, without repeating its first particle. */
export interface IAutoMovieGarmentRim {
  readonly particles: readonly number[];
  /**
   * Opening name on the segment from each particle to its successor, or the
   * overlay's id where the segment is sewn onto the face of another piece.
   */
  readonly names: readonly string[];
}
