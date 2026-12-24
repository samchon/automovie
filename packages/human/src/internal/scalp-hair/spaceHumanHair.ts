/**
 * Set the points of a drawn hair where it bends, on the curve through them.
 *
 * A hair grows in equal steps, which leaves straight stretches of a centimetre
 * over the crown and corners between them. Drawn straight, a stretch of length
 * `h` strays from a curve of curvature `c` by `c h h / 8`. One stray for every
 * stretch asks for points as dense as the square root of the curvature. Half of
 * them stay evenly spread, so no stretch is longer than twice its equal step
 * and shading along the hair keeps its samples. The curve is the centripetal
 * Catmull-Rom spline, which makes no loop between uneven points.
 *
 * @param points Place of every point of one hair, three numbers each. Receives
 *   the new places. The two ends stay.
 * @returns Where each new point stands along the old ones, in steps.
 */
export function spaceHumanHair(points: Float64Array): Float64Array {
  const last: number = points.length / 3 - 1;
  const own: Float64Array = points.slice();
  const lengths: Float64Array = new Float64Array(last);
  let total: number = 0;
  for (let k: number = 0; k < last; ++k) {
    lengths[k] =
      Math.hypot(own[3 * k + 3]! - own[3 * k]!, own[3 * k + 4]! - own[3 * k + 1]!, own[3 * k + 5]! - own[3 * k + 2]!);
    total += lengths[k]!;
  }
  // The turn at each inner point over the length that it serves.
  const bends: Float64Array = new Float64Array(last + 1);
  for (let k: number = 1; k < last; ++k) {
    const [a, b]: number[] = [lengths[k - 1]!, lengths[k]!];
    let along: number = 0;
    for (let axis: number = 0; axis < 3; ++axis)
      along +=
        (own[3 * k +
        axis]! -
        own[3 * k - 3 +
        axis]!) * (own[3 * k +
        3 +
        axis]! -
        own[3 * k +
        axis]!);
    if (a! * b! > 0)
      bends[k] =
        Math.sqrt(2 * Math.acos(Math.min(1, Math.max(-1, along / (a! * b!)))) / (a! + b!));
  }
  bends[0] = bends[1]!;
  bends[last] = bends[last - 1]!;
  let bent: number = 0;
  for (let k: number = 0; k < last; ++k)
    bent += lengths[k]! * (bends[k]! +
    bends[k +
    1]!) / 2;

  const places: Float64Array = new Float64Array(last + 1);
  places[last] = last;
  if (total === 0) return places.map((_: number, k: number): number => k);
  let k: number = 0;
  let passed: number = 0;
  for (let at: number = 1; at < last; ++at) {
    for (;;) {
      const share: number = 0.5 * lengths[k]! / total +
        (bent > 0 ? 0.5 * lengths[k]! * (bends[k]! + bends[k + 1]!) / 2 / bent : 0.5 * lengths[k]! / total);
      const left: number = at / last - passed;
      if (left <= share || k === last - 1) {
        places[at] = k + Math.min(1, left / share);
        break;
      }
      passed += share;
      ++k;
    }
    const t: number = places[at]! - k;
    for (let axis: number = 0; axis < 3; ++axis)
      points[3 * at + axis] = curve(own, lengths, 3 * k + axis, k, last, t);
  }
  return places;
}

/** One coordinate of the spline between points `k` and `k + 1`. */
function curve(
  own: Float64Array,
  lengths: Float64Array,
  at: number,
  k: number,
  last: number,
  t: number,
): number {
  const b: number = own[at]!;
  const c: number = own[at + 3]!;
  const span: number = Math.sqrt(lengths[k]!);
  if (span === 0) return b;
  const before: number = k > 0 ? Math.sqrt(lengths[k - 1]!) : 0;
  const after: number = k < last - 1 ? Math.sqrt(lengths[k + 1]!) : 0;
  // Slopes at both ends over this stretch. An end of the hair keeps the straight one.
  const from: number = before === 0
    ? c - b
    : span * ((b - own[at - 3]!) / before - (c - own[at - 3]!) / (before + span) + (c - b) / span);
  const to: number = after === 0
    ? c - b
    : span * ((c - b) / span - (own[at + 6]! - b) / (span + after) + (own[at + 6]! - c) / after);
  const s: number = t * t;
  return b +
    t * from +
    s * (3 * (c -
    b) -
    2 * from -
    to) +
    s * t * (2 * (b -
    c) +
    from +
    to);
}
