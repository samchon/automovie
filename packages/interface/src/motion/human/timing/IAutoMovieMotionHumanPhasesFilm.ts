import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * A phase that lasts until a second of the film, such as a contact matched to a
 * cut or a score. It takes no time when that second has already passed.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesFilm {
  /** The variant's tag. */
  type: "film";

  /**
   * The film second.
   *
   * @minimum 0
   */
  time: number;

  /**
   * Time of the performer's own that follows this phase and must end at the
   * second; the phase ends that much earlier. None when absent.
   */
  before?: IAutoMovieMotionHumanPhases.Length;
}
