import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuditTiming,
} from "@automovie/interface";

/** Accept simultaneous events and report each missing or reversed event. */
export function readHumanAuditEventOrderFaults(
  span: IAutoMovieMotionHumanAuditTiming.ISpan,
  events: readonly string[],
): string[] {
  const out: string[] = [];
  let last: IAutoMovieMotionEvent | undefined;
  for (const name of events) {
    const found: IAutoMovieMotionEvent | undefined = span.plan.events.find(
      (e: IAutoMovieMotionEvent): boolean => e.name === name,
    );
    if (found === undefined) {
      out.push(`${span.name}: no event ${name}`);
      continue;
    }
    if (last !== undefined && found.time < last.time)
      out.push(
        `${span.name}: ${name} at ${found.time} s before ${last.name} at ${last.time}`,
      );
    last = found;
  }
  return out;
}
