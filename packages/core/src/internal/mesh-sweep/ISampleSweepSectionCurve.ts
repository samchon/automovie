import type { IAutoMovieSweepSection } from "@automovie/interface";

/** A section curve's point reader and segment count. */
export interface ISampleSweepSectionCurve {
  point: (t: number) => IAutoMovieSweepSection.IPoint;
  segments: number;
}
