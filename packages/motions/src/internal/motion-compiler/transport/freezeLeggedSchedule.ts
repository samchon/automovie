import type { IAutoMovieMotionLegged } from "@automovie/interface";

/**
 * Protect the schedule visible to every accepted reader of this generation.
 * The cycle returns the very footfall arrays on the strides. All these
 * records come from footfall planning and contain scalar fields or ids.
 */
export function freezeLeggedSchedule(plan: IAutoMovieMotionLegged.IPlan): void {
  for (const stride of plan.strides) {
    for (const foot of stride.footfalls) Object.freeze(foot);
    for (const pair of stride.pairs) Object.freeze(pair);
    Object.freeze(stride.footfalls);
    Object.freeze(stride.pairs);
    Object.freeze(stride);
  }
  for (const stance of plan.stances) Object.freeze(stance);
  for (const instant of plan.instants) Object.freeze(instant);
  Object.freeze(plan.strides);
  Object.freeze(plan.stances);
  Object.freeze(plan.instants);
  Object.freeze(plan.cycle);
  Object.freeze(plan);
}
