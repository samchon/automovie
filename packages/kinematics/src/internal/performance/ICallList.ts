import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPerformanceCall } from "./IPerformanceCall";

export interface ICallList {
  readonly performers: readonly string[];
  readonly calls: readonly Omit<IPerformanceCall, "entry" | "facts" | "bar">[];
  readonly cues: readonly Reader.ICue[];
}
