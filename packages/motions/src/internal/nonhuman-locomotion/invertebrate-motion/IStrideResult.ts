import type { IAutoMovieCoreKernelError } from "@automovie/core";
import type { IAutoMovieMotionCycle, IAutoMovieResult } from "@automovie/interface";

import type { StrideRefusal } from "./StrideRefusal";

/** A stride clock with its footfalls, or all gait and clock findings. */
export type IStrideResult = IAutoMovieResult<
  IAutoMovieMotionCycle.IPlanned,
  IAutoMovieCoreKernelError<StrideRefusal>,
  null
>;
