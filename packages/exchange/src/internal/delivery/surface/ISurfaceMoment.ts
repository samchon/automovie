import type { IAutoMovieMesh } from "@automovie/interface";

/** One owned sample of a surface. */
export interface ISurfaceMoment {
  /** Seconds on the clock of the clip, zero at its first sample. */
  readonly time: number;

  /** World-space surface at that second. */
  readonly mesh: IAutoMovieMesh;
}
