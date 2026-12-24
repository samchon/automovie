/**
 * The `Latency`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanResponseLatencyValue {
  /** Normal reaction-delay mean, seconds; drawn delays are floored at zero. */
  mean: number;
  /** Normal reaction-delay standard deviation, seconds. */
  spread: number;
}
