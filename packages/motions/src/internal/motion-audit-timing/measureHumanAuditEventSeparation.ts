import type { IAutoMovieMotionHumanAuditTiming } from "@automovie/interface";

import { readHumanAuditEventTime } from "./readHumanAuditEventTime";

/** Measure the separation between named events in two placed actions. */
export function measureHumanAuditEventSeparation(
  a: IAutoMovieMotionHumanAuditTiming.ISpan,
  first: string,
  b: IAutoMovieMotionHumanAuditTiming.ISpan,
  second: string,
): number {
  return Math.abs(
    readHumanAuditEventTime(a, first) - readHumanAuditEventTime(b, second),
  );
}
