import type { IAutoMoviePlacement } from "@automovie/interface";

/** One lane of non-overlapping placements and the time it ends. */
export interface ICompilePerformanceLane {
  end: number;
  placements: IAutoMoviePlacement[];
}
