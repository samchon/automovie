/** A produced value. */
export interface IAutoMovieResultSuccess<T> {
  /** Discriminator of a produced value. */
  success: true;

  /** The value the operation produced. */
  value: T;
}
