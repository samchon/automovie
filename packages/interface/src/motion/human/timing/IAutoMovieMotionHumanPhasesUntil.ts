import type { IAutoMovieMotionPerformance } from "../../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";

/**
 * A phase that lasts until another placed action reaches an event. It takes no
 * time when that event has already passed.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesUntil {
  /** The variant's tag. */
  type: "until";

  /** The anchor of the other action. */
  against: IAutoMovieMotionPerformance.IActionKey;

  /** The event waited for; that action's decisive event when absent. */
  event?: string;

  /** Time added after the later of the event and the phase's opening; none when absent. */
  after?: IAutoMovieMotionHumanPhases.Length;

  /**
   * Time of the performer's own that follows this phase and must end at the
   * event; the phase ends that much earlier. None when absent.
   */
  before?: IAutoMovieMotionHumanPhases.Length;
}
