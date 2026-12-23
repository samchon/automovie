/**
 * A named length of a pause or of a short phase.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type AutoMovieMotionHumanTimingPause =
  | "none"
  | "brief"
  | "beat"
  | "long";
