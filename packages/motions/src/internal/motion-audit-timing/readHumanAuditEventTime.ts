import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuditTiming,
} from "@automovie/interface";

/** Resolve an event to film seconds, reporting the declared names if it is absent. */
export function readHumanAuditEventTime(
  span: IAutoMovieMotionHumanAuditTiming.ISpan,
  event: string,
): number {
  const found: IAutoMovieMotionEvent | undefined = span.plan.events.find(
    (e: IAutoMovieMotionEvent): boolean => e.name === event,
  );
  if (found === undefined)
    throw new Error(
      `${span.name} declares no event ${event}; it declares ${span.plan.events.map((e: IAutoMovieMotionEvent): string => e.name).join(", ") || "none"}`,
    );
  return span.offset + found.time;
}
