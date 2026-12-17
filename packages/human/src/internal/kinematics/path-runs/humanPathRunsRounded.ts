/**
 * The integral of the quintic smoothstep turning from 0 to 1 over `[c - w, c + w]`, with its first two derivatives: 0 below the
 * window, `s - c` above it, C2 throughout; a window of 0 is the corner itself. A weighted sum of these draws a piecewise-linear function
 * with every corner rounded over its window, and moves nothing outside the windows of the corners it has passed.
 *
 * @param s The station, mm.
 * @param c The corner, mm.
 * @param w The window's half length, mm.
 * @returns `[value, first derivative, second derivative]`.
 */
export function humanPathRunsRounded(
  s: number,
  c: number,
  w: number,
): [number, number, number] {
  if (w === 0) return s <= c ? [0, 0, 0] : [s - c, 1, 0];
  const x: number = (s - c + w) / (2 * w);
  if (x <= 0) return [0, 0, 0];
  if (x >= 1) return [s - c, 1, 0];
  return [
    2 * w * x * x * x * x * (2.5 + x * (-3 + x)),
    x * x * x * (10 + x * (-15 + 6 * x)),
    (30 * x * x * (1 - x) * (1 - x)) / (2 * w),
  ];
}
