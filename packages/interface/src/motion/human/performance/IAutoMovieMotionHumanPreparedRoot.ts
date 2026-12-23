import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * The body's place and rotation, in the world or in a live input's frame.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedRoot
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "root";

  /** The live input whose frame it is expressed in; the world when absent. */
  input?: string;

  /**
   * `replace` places the body; `add` moves it by the place and turns it by the
   * rotation in the world, about its own place, over the motion beneath.
   * `replace` when absent.
   */
  blend?: "replace" | "add";

  /** The place, metres, width 3. */
  position: IAutoMovieMotionHumanPreparedCurve;

  /** The rotation, width 4. */
  rotation: IAutoMovieMotionHumanPreparedCurve;
}
