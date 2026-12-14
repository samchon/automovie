import type { IBatchMap } from "./IBatchMap";

/**
 * Choose the in-between angles of a pose-driven sparse displacement so that
 * linear interpolation between neighbouring samples stays within `tolerance`
 * of the displacement itself.
 *
 * Own: starting from both ends, an interval is accepted when the displacement
 * at its quarter points and midpoint differs from the linear interpolation of
 * its ends by at most `tolerance` at every vertex, a missing vertex counting
 * as zero; otherwise its midpoint is kept and both halves are checked, their
 * midpoints being the interval's quarter points. Checking three interior
 * points instead of the midpoint alone catches a displacement that bends
 * twice within an interval, as contact's onset does. Splitting stops at
 * `limit` kept samples.
 *
 * @param sample The displacement at an angle: the moved vertices in
 *   increasing order and their displacements `[x, y, z, ...]`.
 * @param batchMap Optional parallel map for the two quarter samples of an
 *   interval; the synchronous default keeps results bit-identical either way
 *   because each angle's displacement is a pure function of the angle.
 * @returns The kept samples by increasing angle, both ends included.
 */
export function bakeImplicitInBetweens(input: {
  from: number;
  to: number;
  tolerance: number;
  limit: number;
  sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
  batchMap?: IBatchMap;
}): { angle: number; vertices: Int32Array; shifts: Float64Array }[] {
  const { from, to, tolerance, limit } = input;
  if (!(to > from))
    throw new Error("In-betweens need an increasing angle range.");
  const batchMap: IBatchMap =
    input.batchMap ??
    (<T, U>(items: readonly T[], run: (item: T, index: number) => U): U[] =>
      items.map((item: T, index: number): U => run(item, index)));
  function sample(angle: number): ISample {
    return { angle, ...input.sample(angle) };
  }
  function measure(low: ISample, middle: ISample, high: ISample): IInterval {
    const quarters: ISample[] = batchMap(
      [(low.angle + middle.angle) / 2, (middle.angle + high.angle) / 2],
      sample,
    );
    const left: ISample = quarters[0]!;
    const right: ISample = quarters[1]!;
    return {
      low,
      middle,
      high,
      left,
      right,
      error: Math.max(
        deviation(low, high, 0.25, left),
        deviation(low, high, 0.5, middle),
        deviation(low, high, 0.75, right),
        onsetKinkError(low, left, middle, right, high),
      ),
    };
  }
  const first: ISample = sample(from);
  const last: ISample = sample(to);
  const kept: ISample[] = [first, last];
  const pending: IInterval[] =
    limit > 2 ? [measure(first, sample((from + to) / 2), last)] : [];
  for (;;) {
    let worst: number = 0;
    for (let i: number = 1; i < pending.length; ++i)
      if (pending[i]!.error > pending[worst]!.error) worst = i;
    const interval: IInterval | undefined = pending[worst];
    if (
      interval === undefined ||
      interval.error <= tolerance ||
      kept.length >= limit
    )
      break;
    pending.splice(worst, 1);
    kept.push(interval.middle);
    if (kept.length < limit)
      pending.push(
        measure(interval.low, interval.left, interval.middle),
        measure(interval.middle, interval.right, interval.high),
      );
  }
  return kept.sort((a: ISample, b: ISample): number => a.angle - b.angle);
}

interface ISample {
  angle: number;
  vertices: Int32Array;
  shifts: Float64Array;
}

interface IInterval {
  low: ISample;
  middle: ISample;
  high: ISample;
  left: ISample;
  right: ISample;
  error: number;
}

/**
 * Largest distance between a sample and its ends' interpolation at `share`.
 *
 * The vertex lists of every sample increase strictly, so the per-vertex
 * weighted sum is a three-way merge with no per-vertex allocation. Each
 * vertex accumulates in the fixed source order `low`, `high`, `inner` —
 * bit-identical to the map accumulation it replaces.
 */
function deviation(
  low: ISample,
  high: ISample,
  share: number,
  inner: ISample,
): number {
  const wl: number = 1 - share;
  const wh: number = share;
  const wi: number = -1;
  const lv: Int32Array = low.vertices;
  const hv: Int32Array = high.vertices;
  const iv: Int32Array = inner.vertices;
  let li: number = 0;
  let hi: number = 0;
  let ii: number = 0;
  let worst: number = 0;
  for (;;) {
    let next: number = -1;
    if (li < lv.length) next = lv[li]!;
    if (hi < hv.length && (next < 0 || hv[hi]! < next)) next = hv[hi]!;
    if (ii < iv.length && (next < 0 || iv[ii]! < next)) next = iv[ii]!;
    if (next < 0) break;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    while (li < lv.length && lv[li] === next) {
      x += wl * low.shifts[3 * li]!;
      y += wl * low.shifts[3 * li + 1]!;
      z += wl * low.shifts[3 * li + 2]!;
      ++li;
    }
    while (hi < hv.length && hv[hi] === next) {
      x += wh * high.shifts[3 * hi]!;
      y += wh * high.shifts[3 * hi + 1]!;
      z += wh * high.shifts[3 * hi + 2]!;
      ++hi;
    }
    while (ii < iv.length && iv[ii] === next) {
      x += wi * inner.shifts[3 * ii]!;
      y += wi * inner.shifts[3 * ii + 1]!;
      z += wi * inner.shifts[3 * ii + 2]!;
      ++ii;
    }
    worst = Math.max(worst, Math.hypot(x, y, z));
  }
  return worst;
}

/**
 * Estimate the chord error at a contact-onset kink lying between consecutive
 * quarter samples without extra evaluations. When a vertex is inactive at one
 * endpoint (`0`) and active at the other (`H`), extrapolating the active
 * secant back to zero locates the kink `t*` inside the inactive-to-active
 * quarter where the linear chord `(0, 0) -> (1, H)` peaks at `t* * H`.
 */
function onsetKinkError(
  s0: ISample,
  s1: ISample,
  s2: ISample,
  s3: ISample,
  s4: ISample,
): number {
  let worst: number = 0;
  // Ascending onset: inactive at s0 (0), active at s4 (H > 0). The walk over
  // `s4`'s strictly increasing vertices advances one cursor per other sample,
  // so no per-vertex map or tuple is allocated; every magnitude is the same
  // hypot of the same shifts the map version precomputed.
  const up: Int32Array = new Int32Array(4);
  const v4: Int32Array = s4.vertices;
  for (let p: number = 0; p < v4.length; ++p) {
    const v: number = v4[p]!;
    if (p + 1 < v4.length && v4[p + 1] === v) continue;
    const h: number = magnitude(s4, p);
    if (magnitudeAt(s0, up, 0, v) > 0 || !(h > 0)) continue;
    const y1: number = magnitudeAt(s1, up, 1, v);
    const y2: number = magnitudeAt(s2, up, 2, v);
    const y3: number = magnitudeAt(s3, up, 3, v);
    if (y2 === 0 && y3 > 0 && h > y3) {
      const tStar: number = 0.75 - (0.25 * y3) / (h - y3);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, tStar * h);
    } else if (y1 === 0 && y2 > 0 && y3 > y2) {
      const tStar: number = 0.5 - (0.25 * y2) / (y3 - y2);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, tStar * h);
    } else if (y3 === 0) {
      // Onset lies inside (0.75, 1): chord at 0.75 already gives 0.75 * h,
      // and at the kink t* > 0.75 it is strictly larger (bounded by h).
      worst = Math.max(worst, 0.875 * h);
    }
  }
  // Descending release: active at s0 (H > 0), inactive at s4 (0).
  const down: Int32Array = new Int32Array(4);
  const v0: Int32Array = s0.vertices;
  for (let p: number = 0; p < v0.length; ++p) {
    const v: number = v0[p]!;
    if (p + 1 < v0.length && v0[p + 1] === v) continue;
    const h: number = magnitude(s0, p);
    if (magnitudeAt(s4, down, 3, v) > 0 || !(h > 0)) continue;
    const y1: number = magnitudeAt(s1, down, 0, v);
    const y2: number = magnitudeAt(s2, down, 1, v);
    const y3: number = magnitudeAt(s3, down, 2, v);
    if (y2 === 0 && y1 > 0 && h > y1) {
      const tStar: number = 0.25 + (0.25 * y1) / (h - y1);
      if (tStar > 0.25 && tStar < 0.5) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y3 === 0 && y2 > 0 && y1 > y2) {
      const tStar: number = 0.5 + (0.25 * y2) / (y1 - y2);
      if (tStar > 0.5 && tStar < 0.75) worst = Math.max(worst, (1 - tStar) * h);
    } else if (y1 === 0) {
      worst = Math.max(worst, 0.875 * h);
    }
  }
  return worst;
}

/** Displacement magnitude of a sample's vertex at packed offset `at`. */
function magnitude(s: ISample, at: number): number {
  return Math.hypot(
    s.shifts[3 * at]!,
    s.shifts[3 * at + 1]!,
    s.shifts[3 * at + 2]!,
  );
}

/**
 * Displacement magnitude of vertex `v` in `s`, zero when absent. `cursors[k]`
 * only advances because the queried vertices increase strictly along the
 * caller's walk.
 */
function magnitudeAt(
  s: ISample,
  cursors: Int32Array,
  k: number,
  v: number,
): number {
  const vs: Int32Array = s.vertices;
  let at: number = cursors[k]!;
  while (at < vs.length && vs[at]! < v) ++at;
  cursors[k] = at;
  return at < vs.length && vs[at] === v ? magnitude(s, at) : 0;
}
