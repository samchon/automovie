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
 * @returns The kept samples by increasing angle, both ends included.
 */
export function bakeImplicitInBetweens(input: {
  from: number;
  to: number;
  tolerance: number;
  limit: number;
  sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
}): { angle: number; vertices: Int32Array; shifts: Float64Array }[] {
  const { from, to, tolerance, limit } = input;
  if (!(to > from))
    throw new Error("In-betweens need an increasing angle range.");
  function sample(angle: number): ISample {
    return { angle, ...input.sample(angle) };
  }
  function measure(low: ISample, middle: ISample, high: ISample): IInterval {
    const left: ISample = sample((low.angle + middle.angle) / 2);
    const right: ISample = sample((middle.angle + high.angle) / 2);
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

/** Largest distance between a sample and its ends' interpolation at `share`. */
function deviation(
  low: ISample,
  high: ISample,
  share: number,
  inner: ISample,
): number {
  const sum: Map<number, number[]> = new Map();
  for (const [source, weight] of [
    [low, 1 - share],
    [high, share],
    [inner, -1],
  ] as const)
    source.vertices.forEach((v: number, at: number): void => {
      const entry: number[] = sum.get(v) ?? [0, 0, 0];
      for (let k: number = 0; k < 3; ++k)
        entry[k] = entry[k]! + weight * source.shifts[3 * at + k]!;
      sum.set(v, entry);
    });
  let worst: number = 0;
  for (const entry of sum.values())
    worst = Math.max(worst, Math.hypot(entry[0]!, entry[1]!, entry[2]!));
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
  const mags: Map<number, number>[] = [s0, s1, s2, s3, s4].map(
    (s: ISample): Map<number, number> => {
      const m: Map<number, number> = new Map();
      s.vertices.forEach((v: number, at: number): void => {
        m.set(
          v,
          Math.hypot(
            s.shifts[3 * at]!,
            s.shifts[3 * at + 1]!,
            s.shifts[3 * at + 2]!,
          ),
        );
      });
      return m;
    },
  );
  let worst: number = 0;
  // Ascending onset: inactive at s0 (0), active at s4 (H > 0).
  for (const [v, h] of mags[4]!) {
    if ((mags[0]!.get(v) ?? 0) > 0 || !(h > 0)) continue;
    const y1: number = mags[1]!.get(v) ?? 0;
    const y2: number = mags[2]!.get(v) ?? 0;
    const y3: number = mags[3]!.get(v) ?? 0;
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
  for (const [v, h] of mags[0]!) {
    if ((mags[4]!.get(v) ?? 0) > 0 || !(h > 0)) continue;
    const y1: number = mags[1]!.get(v) ?? 0;
    const y2: number = mags[2]!.get(v) ?? 0;
    const y3: number = mags[3]!.get(v) ?? 0;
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
