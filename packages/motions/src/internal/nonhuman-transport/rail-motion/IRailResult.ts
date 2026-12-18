import type {
  AutoMovieCoreMotionProfile,
  IAutoMovieCoreKernelError,
  IAutoMovieCoreMotionChainAlong,
} from "@automovie/core";
import type { IAutoMovieResult } from "@automovie/interface";

/** A bound train or tram, or findings about the trip and consist. */
export type IRailResult<T> = IAutoMovieResult<
  T,
  IAutoMovieCoreKernelError<IAutoMovieCoreMotionChainAlong.RefusalKind | AutoMovieCoreMotionProfile.ProfileRefusal | "head">,
  null
>;
