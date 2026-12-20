import type { IAutoMoviePerformanceReader } from "@automovie/interface";

/** Action-relative seconds. Silent anchors remain available for synchronization. */
export interface IPhasePlan {
  readonly seconds: number;
  readonly instants: readonly IAutoMoviePerformanceReader.IAnchor[];
  readonly events: readonly IAutoMoviePerformanceReader.IAnchor[];
}
