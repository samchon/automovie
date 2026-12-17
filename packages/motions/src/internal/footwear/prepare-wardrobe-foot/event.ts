import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/**
 * Find an actual phase boundary in seconds.
 */
export function event(
  plan: IAutoMovieMotionHumanActionPlan,
  name: string,
): number {
  return (
    plan.events.find(
      (key: IAutoMovieMotionEvent): boolean => key.name === name,
    )!.time
  );
}
