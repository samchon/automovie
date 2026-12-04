import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

// Cadence fitting reads only the gait's named times. Contact scans are
// done once on the final footprint plan.
export function walkWindowsEvents(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): IAutoMovieMotionEvent[] {
  return steps.events.map(
    (event): IAutoMovieMotionEvent => ({
      name: event.name,
      time: event.time,
    }),
  );
}
