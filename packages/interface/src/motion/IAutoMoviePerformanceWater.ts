import type { IAutoMovieFluidSpraySample } from "../fluid";
import type { IAutoMovieMesh } from "../model";

/** Water display state at one film instant. */
export interface IAutoMoviePerformanceWater {
  readonly type: "water";
  readonly subject: string;
  readonly mesh: IAutoMovieMesh;
  /** Null if no spray state exists. An observed sample may have no particles. */
  readonly spray: IAutoMovieFluidSpraySample | null;
}
