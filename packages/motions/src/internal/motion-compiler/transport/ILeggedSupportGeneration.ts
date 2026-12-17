import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedSupportBinding,
} from "@automovie/interface";

import type { IMotionPoseProjection } from "../IMotionPoseProjection";
import type { ILeggedTimingGeneration } from "./ILeggedTimingGeneration";

/** One movement slot, retaining the two generations required for reuse. */
export interface ILeggedSupportGeneration {
  readonly timing: ILeggedTimingGeneration;
  readonly binding: IAutoMovieMotionLeggedSupportBinding;
  /** Available only when the fit reached its terrain input and used no live ground. */
  readonly projection: IMotionPoseProjection<string> | undefined;
  readonly result: IAutoMovieMotionLegged.IMoveResult<string, string, string>;
}
