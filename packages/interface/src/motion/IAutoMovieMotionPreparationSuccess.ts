/** Admission of the fixed inputs to a motion operation. */
export interface IAutoMovieMotionPreparationSuccess<T> {
  /** Marks admitted inputs. */
  readonly success: true;

  /** The admitted data or reader. */
  readonly value: T;
}
