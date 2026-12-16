import type { IMotionTraceEvent } from "./IMotionTraceEvent";

/**
 * Optional synchronous explanation sink. Call with trace?.(...) after the
 * decision so a disabled trace allocates no records or operand snapshots.
 * Emit only already known facts. A witness must never activate a reader.
 */
export type MotionTrace = (event: IMotionTraceEvent) => void;
