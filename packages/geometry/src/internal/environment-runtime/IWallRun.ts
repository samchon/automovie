import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieVector2,
} from "@automovie/interface";

/** One straight wall of a storey, whose frame runs from `a` to `b` with `+Z` toward `to`. */
export interface IWallRun {
  readonly a: IAutoMovieEnvironmentPlanPoint;
  readonly b: IAutoMovieEnvironmentPlanPoint;
  readonly from: string;
  to: string | null;
  readonly length: number;
  thickness: number;
  finish: IAutoMovieEnvironmentFinish;
  /** Degrees by which its top leans toward `+Z`. */
  lean: number;
  /** Its face in its own plane, against the clock seen from `+Z`. */
  outline: readonly IAutoMovieVector2[];
}
