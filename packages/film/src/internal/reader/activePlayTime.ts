import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { orderTime } from "../edit-clock/orderTime";
import { outputTime } from "../edit-clock/outputTime";

/**
 * Map a shot-local exact instant to production time when it lies inside the
 * active trimmed window `[span.activeStart, span.activeEnd)`, or return `null`
 * when trimmed out.
 */
export function activePlayTime(span: ISpan, local: IRatio): IRatio | null {
  const time: IRatio = outputTime(span, local);
  return orderTime(time, span.activeStart) < 0n ||
    orderTime(span.activeEnd, time) <= 0n
    ? null
    : time;
}
