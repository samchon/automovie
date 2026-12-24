import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { RideState } from "./RideState";

export type RideRoot = (
  instant: Reader.IInstant,
) => Result<RideState | null, Finding, null>;
