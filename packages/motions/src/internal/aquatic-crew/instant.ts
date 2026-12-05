import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

/** Native event on a vehicle plan's clock. */
export function instant<Link extends string>(
  plan: IAutoMovieMotionEntityPlan<Link>,
  name: string,
): number | undefined {
  return plan.instants.find(
    (event: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      event.name === name,
  )?.time;
}
