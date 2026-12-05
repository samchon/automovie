import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The march: steps a minute, the step in metres (the regulation's 30 inches,
 * the same for every marcher), and the arm's swing. TC 3-21.5 gives the arm 9
 * inches to the front and 6 to the rear of the trouser seam, about 17 degrees
 * each way on a 0.65 m arm (unverified in the current edition); the elbow
 * nearly straight is provisional. A called drill keeps its count without
 * free step-to-step unevenness.
 */
export const HUMAN_GAIT_MARCH: Readonly<IMARCHItem> = {
  cadence: 120,
  step: 0.762,
  arms: { shoulder: 17, elbow: 10, swing: 0 },
  unevenness: 0,
};

/**
 * The record of `IMARCHItem`'s site.
 */
type IMARCHItem = {
  cadence: number;
  step: number;
  arms: IAutoMovieMotionHumanWalkGait["arms"];
  unevenness: number;
};
