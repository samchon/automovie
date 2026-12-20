import type { IAutoMovieSweepSection } from "@automovie/interface";

/** A section row prepared at one spine parameter. */
export interface ISweepSectionRow {
  profile: (v: number) => number;
  shape: (v: number, loop?: number) => IAutoMovieSweepSection.IPoint;
}
