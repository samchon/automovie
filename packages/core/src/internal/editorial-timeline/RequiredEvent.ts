import type { IAutoMovieEditPlan } from "@automovie/interface";

/**
 * A requirement for one exact event on one play of a shot in the cut.
 */
export type RequiredEvent = NonNullable<IAutoMovieEditPlan["requiredEvents"]>[number];
