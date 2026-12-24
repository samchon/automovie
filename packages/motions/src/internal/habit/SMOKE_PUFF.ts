import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/**
 * Seconds of one puff.
 *
 * The bounds are the rounded mean durations of the two studies.
 *
 * @reference https://pmc.ncbi.nlm.nih.gov/articles/PMC6348467/
 * @reference https://clinicaltrials.gov/study/NCT04844762?tab=results
 */
export const SMOKE_PUFF: IAutoMovieMotionHumanPhases.Length = {
  type: "between",
  key: "smoke.puff",
  minimum: 1.6,
  maximum: 2.1,
  source: {
    type: "cited",
    citation: "Pennsylvania Adult Smoking Study, PMC6348467, mean puff duration and NCT04844762 results, roll-your-own arm, rounded mean puff duration.",
  },
};
