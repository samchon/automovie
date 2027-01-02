/**
 * End a hair where it first meets a level, with its points spread evenly again.
 *
 * @param points Points of the hair, changed in place.
 * @param level Height of the cut.
 */
export function trimHumanHair(points: Float64Array, level: number): void {
  const last: number = points.length / 3 - 1;
  let k: number = 1;
  while (k <= last && points[3 * k + 1]! > level) ++k;
  if (k > last) return;
  const over: number = Math.max(0, points[3 * k - 2]! - level);
  const full: number = Math.max(
    0.02,
    k - 1 + over / (over + level - points[3 * k + 1]! || 1),
  );
  if (full >= last) return;
  // Walk backwards: every sampled source index `from + 1 <= i`, so resampling
  // stays strictly in place without copying the hair path.
  for (let i: number = last; i >= 1; --i) {
    const place: number = full * i / last;
    const from: number = Math.min(last - 1, Math.floor(place));
    const share: number = place - from;
    const dst: number = 3 * i;
    const src: number = 3 * from;
    for (let axis: number = 0; axis < 3; ++axis)
      points[dst + axis] =
        (1 - share) * points[src + axis]! + share * points[src + 3 + axis]!;
  }
}
