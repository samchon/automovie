import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILineStop } from "./ILineStop";

/** A stretch of a line that nothing touches between its two ends. */
export interface ILineSpan {
  readonly type: "span";
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Distance between both, metres. */
  readonly length: number;
  /** Supports between these ends that are clear when taut. */
  readonly clear?: readonly ILineStop.IRound[];
}
