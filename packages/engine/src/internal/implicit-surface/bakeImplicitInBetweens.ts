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
  if (!(to > from)) throw new Error("In-betweens need an increasing angle range.");
  const sampled: Map<number, ISample> = new Map();
  const sample = (angle: number): ISample => {
    const known: ISample | undefined = sampled.get(angle);
    if (known !== undefined) return known;
    const fresh: ISample = { angle, ...input.sample(angle) };
    sampled.set(angle, fresh);
    return fresh;
  };
  const first: ISample = sample(from);
  const last: ISample = sample(to);
  const kept: ISample[] = [first, last];
  const pending: [ISample, ISample][] = [[first, last]];
  while (pending.length > 0 && kept.length < limit) {
    const [low, high] = pending.shift()!;
    const span: number = high.angle - low.angle;
    const worst: number = Math.max(
      ...[0.25, 0.5, 0.75].map((share: number): number =>
        deviation(low, high, share, sample(low.angle + share * span)),
      ),
    );
    if (worst <= tolerance) continue;
    const middle: ISample = sample(low.angle + span / 2);
    kept.push(middle);
    pending.push([low, middle], [middle, high]);
  }
  return kept.sort((a: ISample, b: ISample): number => a.angle - b.angle);
}

interface ISample {
  angle: number;
  vertices: Int32Array;
  shifts: Float64Array;
}

/** Largest distance between a sample and its ends' interpolation at `share`. */
function deviation(low: ISample, high: ISample, share: number, inner: ISample): number {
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
