import type { IAutoMovieMotionHumanActionPlan } from "@automovie/interface";

/*
 * Genuine current-person exact FK source borrowed only by actual observations.
 */
export type IHumanPlacedFK = Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2];
