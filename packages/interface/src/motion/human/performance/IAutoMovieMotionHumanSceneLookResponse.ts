/**
 * The listener turns the head to the speaker.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSceneLookResponse {
  /** Discriminator. */
  type: "look";
}
