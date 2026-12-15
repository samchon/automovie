import type { IAutoMovieMotionTakeAnchor } from "@automovie/interface";

/** Edited time and optional occurrence of a take. */
export interface IMotionTakeSelection {
  outputSeconds: number;
  entry?: number;
  side?: IAutoMovieMotionTakeAnchor["side"];
}
