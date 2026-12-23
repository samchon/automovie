import type { IAutoMovieMotionHumanPhasesPaced } from "./IAutoMovieMotionHumanPhasesPaced";
import type { IAutoMovieMotionHumanPhasesTravel } from "./IAutoMovieMotionHumanPhasesTravel";

/**
 * A movement in free space with no target to stop on (a swing out of the
 * way, a return to the side), timed by its distance.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesTransport {
  /** The variant's tag. */
  type: "transport";

  /** The distance travelled: a goal the compiler measures to, or metres. */
  reach: number | IAutoMovieMotionHumanPhasesTravel;

  /**
   * Metres covered in the stated seconds at a steady pace. The performer's
   * `style.transport` when absent. Distance alone does not determine time, so
   * the compiler refuses a movement that has neither.
   */
  pace?: IAutoMovieMotionHumanPhasesPaced.IPace;
}
