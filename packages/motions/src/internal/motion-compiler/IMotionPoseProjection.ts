import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

/**
 * An immutable stage of one exact plan. The root matches the full pose.
 * Each group lists links whose channels a later stage can still modify.
 * Only fixed and spherical paths can read this stage without travel dependencies.
 */
export interface IMotionPoseProjection<Link extends string = string> {
  readonly plan: IAutoMovieMotionEntityPlan<Link>;
  readonly omitted: readonly (readonly Link[])[];
  readonly pose: IAutoMovieMotionEntityPlan<Link>["pose"];
}
