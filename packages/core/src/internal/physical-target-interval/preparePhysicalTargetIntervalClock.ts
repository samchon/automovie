/** Prepare the share of an interval from `start` over `duration` at `t`, clamped. */
export function preparePhysicalTargetIntervalClock(
  start: number,
  duration: number,
): (t: number) => number {
  return (t: number): number =>
    Math.max(0, Math.min(1, (t - start) / duration));
}
