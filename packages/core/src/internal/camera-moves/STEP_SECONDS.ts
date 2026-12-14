/**
 * Seconds before an entry's start at which a step keeps the reached pose: far
 * above SAME_INSTANT and far below any delivery frame interval, so the
 * frame before the start still shows the reached pose and the frame at the
 * start shows the new one.
 */
export const STEP_SECONDS: number = 1e-6;
