import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanQueueAdvance } from "../../human/templates/interaction/IAutoMovieMotionHumanQueueAdvance";
import type { IAutoMovieMotionSpacingPace } from "./IAutoMovieMotionSpacingPace";
import type { IAutoMovieMotionSpacingWalker } from "./IAutoMovieMotionSpacingWalker";

/**
 * A straight line of performers whose head leaves while each other member steps
 * up into the place ahead and faces the exit.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingAdvancing {
  /** A line that steps up. */
  readonly type: "advancing";

  /**
   * The members from the head back.
   *
   * @minItems 1
   */
  readonly members: readonly IAutoMovieMotionSpacingWalker[];

  /** Where the head goes, world metres. */
  readonly exit: IAutoMovieVector3;

  /** How fast they want to go. */
  readonly pace: IAutoMovieMotionSpacingPace;

  /**
   * When the head leaves: a film second, or the instant of a cue track of the
   * performance that releases the head, such as a compiled agenda's station
   * releases (`IAutoMovieMotionAgendaPlan.releases`), read in film seconds
   * when the performance plans the line.
   */
  readonly start: number | IAutoMovieMotionHumanQueueAdvance.IOn;

  /**
   * Seconds each member waits after the one ahead has walked; 0 when absent.
   *
   * @minimum 0
   */
  readonly delay?: number;
}
