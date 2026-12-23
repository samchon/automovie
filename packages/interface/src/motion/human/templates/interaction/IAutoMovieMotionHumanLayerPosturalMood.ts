import type { IAutoMovieMotionHumanPosturalMood } from "../../performance/IAutoMovieMotionHumanPosturalMood";

/**
 * A carriage worn over part of the film, such as a person who tires. It adds to
 * the carriage of the performer's style.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerPosturalMood {
  /** The variant's tag. */
  readonly type: "posturalMood";

  /**
   * The carriage. How the feet step sets the clock of a route, on which the
   * window of a layer may itself depend, so only the performer's style has it.
   */
  readonly mood: Omit<
    IAutoMovieMotionHumanPosturalMood,
    "stanceWidth" | "cadence"
  >;
}
