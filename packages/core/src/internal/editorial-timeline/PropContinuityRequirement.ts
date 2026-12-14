import type { IAutoMovieEditPlan } from "@automovie/interface";

/** One declared prop-channel requirement. */
export type PropContinuityRequirement = NonNullable<
  IAutoMovieEditPlan["requiredPropContinuity"]
>[number];
