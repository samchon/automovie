import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import type { IHumanTraceSize } from "./IHumanTraceSize";

/*
 * A path laid out and timed over a window: its points in the frame, the
 * pivot a pass's size scales about, the time-optimal timing, the pass's
 * size, and the point in the frame at a second of the window.
 */
export interface IHumanTraceTimed {
  points: readonly IAutoMovieVector3[];
  pivot: IAutoMovieVector3;
  timed: IHumanTracePathTimed;
  size: IHumanTraceSize;
  local: (seconds: number) => IAutoMovieVector3;
}
