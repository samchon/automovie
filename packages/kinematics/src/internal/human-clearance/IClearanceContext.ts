import type { IAutoMovieCompilerRequest } from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";

export interface IClearanceContext {
  readonly request: Pick<IAutoMovieCompilerRequest, "model">;
  readonly snapshot: Pick<IPerformanceSnapshot, "selection" | "props" | "timing">;
}
