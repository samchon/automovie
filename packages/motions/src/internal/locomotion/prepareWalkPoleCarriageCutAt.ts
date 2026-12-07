import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

/**
 * The walk's second of a cut at its own event or share, or undefined when the
 * event is not the walk's.
 */
export function prepareWalkPoleCarriageCutAt(
  cut: IAutoMovieMotionHumanActionContext.ICut,
  events: readonly IAutoMovieMotionEvent[],
  duration: number,
): number | undefined {
  if (cut.ratio !== undefined) return cut.ratio * duration;
  const found: IAutoMovieMotionEvent | undefined = events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === cut.event,
  );
  return found === undefined ? undefined : found.time;
}
