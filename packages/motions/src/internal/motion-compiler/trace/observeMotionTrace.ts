import type { IMotionTraceEvent } from "./IMotionTraceEvent";
import type { MotionTrace } from "./MotionTrace";

/** A private diagnostic sink cannot turn a valid production into a refusal. */
export function observeMotionTrace(
  trace: MotionTrace,
  event: IMotionTraceEvent,
): void {
  try {
    trace(event);
  } catch {
    // Never recursively report an observer failure to the same sink.
  }
}
