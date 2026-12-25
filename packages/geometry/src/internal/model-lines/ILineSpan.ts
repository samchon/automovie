import type { IAutoMovieVector3 } from "@automovie/interface";

/** A stretch of a line that nothing touches between its two ends. */
export interface ILineSpan {
  readonly type: "span";
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;

  /** Distance between both, metres. */
  readonly length: number;
}
