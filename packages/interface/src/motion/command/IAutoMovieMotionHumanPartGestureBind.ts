import type { IAutoMovieMotionHumanGesture } from "../human/authoring/IAutoMovieMotionHumanGesture";
import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";

/** Bind a measured gesture to the supplied clock and the selected support layers. */
export interface IAutoMovieMotionHumanPartGestureBind {
  /** A gesture consumes the declared over slots directly, in order. */
  readonly type: "gestureBind";

  /** Native continuation retaining the measured gesture. */
  readonly stroke: IAutoMovieMotionHumanGesture.IPreparedStroke;

  /** The placement clock, which may include additional instants. */
  readonly phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>;
}
