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
  const held: Float64Array = points.slice();
  for (let i: number = 1; i <= last; ++i) {
    const place: number = full * i / last;
    const from: number = Math.min(last - 1, Math.floor(place));
    const share: number = place - from;
    for (let axis: number = 0; axis < 3; ++axis)
      points[3 * i +
        axis] =
        (1 -
        share) * held[3 * from +
        axis]! + share * held[3 * from +
        3 +
        axis]!;
  }
}
