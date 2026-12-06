import { prepareSmooth } from "./prepareSmooth";

/**
 * Prepare a smooth rise over local seconds.
 *
 * When `end <= start`, the rise steps to 1 at `end`.
 */
export function prepareRamp(
  start: number,
  end: number,
): (t: number) => number {
  if (end <= start) return (t: number): number => (t >= end ? 1 : 0);
  const smooth: (ratio: number) => number = prepareSmooth();
  const duration: number = end - start;
  return (t: number): number => smooth((t - start) / duration);
}
