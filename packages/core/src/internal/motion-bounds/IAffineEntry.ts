import type { IAutoMovieMotionInterval } from "@automovie/interface";

export interface IAffineEntry {
  readonly bracket: IAutoMovieMotionInterval;
  readonly contact: "crossing" | "tangent" | "touch";
  compare(t: number): number;
}
