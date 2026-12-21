import type { IAutoMovieMotionHumanPhasesPaced } from "./IAutoMovieMotionHumanPhasesPaced";
import type { IAutoMovieMotionHumanPhasesTravel } from "./IAutoMovieMotionHumanPhasesTravel";

/**
 * A movement in free space with no target to stop on (a swing out of the
 * way, a return to the side), timed by its distance.
 */
export interface IAutoMovieMotionHumanPhasesTransport {
  /** The variant's tag. */
  type: "transport";

  /** The distance travelled: a goal the compiler measures to, or metres. */
  reach: number | IAutoMovieMotionHumanPhasesTravel;

  /**
   * Metres covered in the stated seconds at a steady pace. Without a
   * measured pace the compiler needs an independent timing law or a
   * bound phase duration. Distance alone does not determine time.
   */
  pace?: IAutoMovieMotionHumanPhasesPaced.IPace;
}
