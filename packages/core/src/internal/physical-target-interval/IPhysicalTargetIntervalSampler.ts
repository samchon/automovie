import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";

/** One bone's goal over the plan by its share. */
export interface IPhysicalTargetIntervalSampler {
  bone: string;
  sample: (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult;
}
