import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionSpacingPace } from "./IAutoMovieMotionSpacingPace";
import type { IAutoMovieMotionSpacingWalker } from "./IAutoMovieMotionSpacingWalker";

/**
 * A straight line of performers whose head leaves while each other member steps
 * up into the place ahead and faces the exit.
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

  /** The film second the head leaves. */
  readonly start: number;

  /**
   * Seconds each member waits after the one ahead has walked; 0 when absent.
   *
   * @minimum 0
   */
  readonly delay?: number;
}
