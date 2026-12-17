import { AutoMovieCoreGravity } from "@automovie/core";

/**
 * Join the common upper limits on pelvis height by a C1 path. A descending
 * walker cannot accelerate down faster than gravity without pulling on a
 * support. Use the same bound on the opposing acceleration.
 *
 * The lower envelope U(s) = min_i { y_i + g (s - t_i)^2 / 4 } consists
 * of parabolic arcs in time order. Its breakpoints follow from pairwise
 * intersections. Then max_s { U(s) - g (t - s)^2 / 2 } is below y_i at
 * every t_i. Its maximizer moves as s = 2t - t_i while on arc i, stopping
 * at each shared boundary. The two pieces meet with the same velocity and
 * accelerate at +g and -g respectively.
 */
export function supportWalkHeights(
  times: readonly number[],
  ceiling: (time: number, index: number) => number,
): { start: number; height: number; speed: number; acceleration: number }[] {
  const g: number = AutoMovieCoreGravity.STANDARD;
  const rows: { t: number; y: number; cut: number }[] = [];
  for (const [i, t] of times.entries()) {
    const y = ceiling(t, i);
    let cut = -Infinity;
    while (rows.length) {
      const left = rows.at(-1)!;
      cut = (y - left.y) / (g * (t - left.t) / 2) + (t + left.t) / 2;
      if (cut > left.cut) break;
      rows.pop();
    }
    rows.push({ t, y, cut: rows.length ? cut : -Infinity });
  }
  const segments: ReturnType<typeof supportWalkHeights> = [];
  const low = times[0]!;
  const high = times.at(-1)!;
  for (const [i, { t, y }] of rows.entries()) {
    const cut = rows[i]!.cut;
    if (i > 0) {
      const prior = rows[i - 1]!;
      const start = Math.max(low, (cut + prior.t) / 2);
      if (start < Math.min(high, (cut + t) / 2))
        segments.push({
          start,
          height: y + g * (cut - t) ** 2 / 4 - g * (start - cut) ** 2 / 2,
          speed: g * (cut - start),
          acceleration: -g,
        });
    }
    const start = Math.max(low, (cut + t) / 2);
    const end = Math.min(high, ((rows[i + 1]?.cut ?? Infinity) + t) / 2);
    if (start < end)
      segments.push({
        start,
        height: y + g * (start - t) ** 2 / 2,
        speed: g * (start - t),
        acceleration: g,
      });
  }
  return segments;
}
