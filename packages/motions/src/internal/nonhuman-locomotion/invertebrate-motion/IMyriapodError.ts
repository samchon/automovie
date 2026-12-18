import type {
  IAutoMovieCoreKernelError,
  IAutoMovieCoreMotionChainAlong,
} from "@automovie/core";

import type { StrideRefusal } from "./StrideRefusal";

/** A chain, gait or clock finding at its original input path. */
export type IMyriapodError = IAutoMovieCoreKernelError<
  IAutoMovieCoreMotionChainAlong.RefusalKind | StrideRefusal
>;
