import type { IAutoMovieMotionHumanLoop } from "../../command/IAutoMovieMotionHumanLoop";
import type { IAutoMovieMotionHumanPartAdd } from "../../command/IAutoMovieMotionHumanPartAdd";
import type { IAutoMovieMotionHumanPartExpression } from "../../command/IAutoMovieMotionHumanPartExpression";
import type { IAutoMovieMotionHumanPartLookAt } from "../../command/IAutoMovieMotionHumanPartLookAt";
import type { IAutoMovieMotionManner } from "../../profile/IAutoMovieMotionManner";
import type { AutoMovieMotionHumanChannelClaim } from "../performance/AutoMovieMotionHumanChannelClaim";

/**
 * What a production changes in a play that a template returned.
 *
 * Every instant is one of the play's own, or `start` or `end`. A change adds to
 * the declaration and removes nothing, so the compiler refuses a face, a gaze
 * or a posture that meets a part of the play on one channel.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPlayChange {
  /** An expression shown on the play's clock. None when absent. */
  readonly face?: IAutoMovieMotionHumanPartExpression["props"];

  /** What the eyes and the head follow on the play's clock. None when absent. */
  readonly gaze?: IAutoMovieMotionHumanPartLookAt["props"];

  /** Joint angles added to the play's poses. None when absent. */
  readonly posture?: IAutoMovieMotionHumanPartAdd["props"];

  /**
   * Members that replace the same members of the play's manner. The play keeps
   * its own when absent. Give every role of a mutual act the same change,
   * because the roles share one clock.
   */
  readonly manner?: IAutoMovieMotionManner;

  /**
   * Channels the play gives up to an overlay, besides those it already yields.
   * None when absent.
   */
  readonly keepFree?: readonly AutoMovieMotionHumanChannelClaim[];

  /**
   * Seconds in which the play's movement dies away when the next action cuts it, in
   * place of those its cut rules state. Zero stops it dead. A redirected cut has none.
   * The rules stay as they are when absent, and the compiler refuses a cut before the
   * end that neither action gives seconds.
   *
   * @minimum 0
   */
  readonly release?: number;

  /** Repeats of the whole play. It keeps its own when absent. */
  readonly loop?: IAutoMovieMotionHumanLoop;

  /**
   * Play the left-right mirror image, with every other change to the play
   * mirrored too, whether made in this call or in another. The play keeps the
   * sides it has when absent.
   */
  readonly mirror?: true;
}
