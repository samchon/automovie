import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieEnvironmentWall,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IWallEnd } from "./IWallEnd";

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
  /** Its ends at `a` and at `b`, where it meets its neighbours. */
  ends: readonly [IWallEnd, IWallEnd];
  /** Optional releasable cutout pieces declared on this wall (#8818). */
  releases?: readonly IAutoMovieEnvironmentWall.IRelease[];
}
