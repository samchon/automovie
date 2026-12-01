/*
 * Progress over a window given by its two seconds, and the readers a clock
 * prepares for a fixed window.
 */

/*
 * Uniform progress with the clock's original short-window step.
 */
export function motionIntervalLinear(from: number, to: number, seconds: number): number {
  if (to - from < 1e-12) return seconds >= to ? 1 : 0;
  return Math.min(1, Math.max(0, (seconds - from) / (to - from)));
}
