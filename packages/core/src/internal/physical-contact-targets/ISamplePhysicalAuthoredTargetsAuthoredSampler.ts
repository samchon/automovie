import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";

/**
 * One bone's motion over the interval.
 */
export interface ISamplePhysicalAuthoredTargetsAuthoredSampler {
  bone: string;
  sample: (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult;
}
