/**
 * The listener deliberately stays still over the response window.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneStillResponse {
  /** Discriminator. */
  type: "still";

  /** Seconds of stillness. */
  hold: number;
}
