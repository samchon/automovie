import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A prop's place and rotation as the motion moves it, in the world or in a live
 * input's frame: a pushed carrier, or a load several hands hold.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedProp
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "prop";

  /** The prop's subject. */
  prop: string;

  /** The live input whose frame it is expressed in; the world when absent. */
  input?: string;

  /** Keep the prop's +Y upright after applying its live course frame. */
  upright?: true;

  /** The place, metres, width 3. */
  position: IAutoMovieMotionHumanPreparedCurve;

  /** The rotation, width 4. */
  rotation: IAutoMovieMotionHumanPreparedCurve;
}
