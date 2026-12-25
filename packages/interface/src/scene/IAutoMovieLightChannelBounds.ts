/**
 * Range of each number of an animated value.
 */
export interface IAutoMovieLightChannelBounds {
  /** Lower bound. */
  min: number;

  /** Upper bound, `Infinity` for none. */
  max: number;

  /** Whether {@link min} itself is allowed (`false` for the spot cone). */
  inclusiveMin: boolean;
}
