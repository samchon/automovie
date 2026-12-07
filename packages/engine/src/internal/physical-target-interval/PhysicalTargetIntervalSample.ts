import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";

/** The selected bones' goals at a second of a fitted target interval. */
export type PhysicalTargetIntervalSample = (
  t: number,
  selected?: readonly string[],
) => Record<string, IAutoMovieSamplePhysicalTarget.IResult>;
