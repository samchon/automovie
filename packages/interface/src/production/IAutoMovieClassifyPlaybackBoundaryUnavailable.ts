/**
 * An instant is not finite, the instants are reversed, or either lies outside
 * `[0, runtime)`.
 */
export interface IAutoMovieClassifyPlaybackBoundaryUnavailable {
  /** The instants could not be classified. */
  readonly success: false;
}
