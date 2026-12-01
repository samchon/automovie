import type { IAutoMovieMotionHumanPreparedTrack } from "./IAutoMovieMotionHumanPreparedTrack";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";

/** The body's place and rotation, in the world or in a live input's frame. */
export interface IAutoMovieMotionHumanPreparedRoot
  extends IAutoMovieMotionHumanPreparedTrack.IBase {
  /** The variant's tag. */
  type: "root";

  /** The live input whose frame it is expressed in; the world when absent. */
  input?: string;

  /** The place, metres, width 3. */
  position: IAutoMovieMotionHumanPreparedCurve;

  /** The rotation, width 4. */
  rotation: IAutoMovieMotionHumanPreparedCurve;
}
