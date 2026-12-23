/**
 * Beats published by an entity's events, such as a drummer's strokes.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesCueTrack {
  /** The variant's tag. */
  type: "cues";

  /** The entity whose events are the beats. */
  entity: string;

  /** The event's name; `beat` when absent. */
  event?: string;

  /**
   * Whether each event is a beat as it falls, or the beats are evened out. Each
   * event is a beat as it falls when absent.
   */
  mode?: "exact" | "regularized";
}
