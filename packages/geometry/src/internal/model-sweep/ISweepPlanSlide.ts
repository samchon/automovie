import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ISweepPlanSlide {
  readonly type: "slide";
  readonly direction: IAutoMovieVector3;
  readonly metres: number;
}
