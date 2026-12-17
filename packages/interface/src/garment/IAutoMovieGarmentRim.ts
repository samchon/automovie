/** An oriented open boundary cycle, without repeating its first particle. */
export interface IAutoMovieGarmentRim {
  readonly particles: readonly number[];
  /** Opening name on the segment from each particle to its successor. */
  readonly names: readonly string[];
}
