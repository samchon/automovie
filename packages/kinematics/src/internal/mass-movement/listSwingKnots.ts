import type { IMassWorld } from "./IMassWorld";

/** List interior samples from an integer index so rounding cannot stop or drift the clock. */
export function listSwingKnots(
  begin: number,
  end: number,
  part: number,
  { near, fine = near, unresolvedSwing }: Pick<IMassWorld, "near" | "unresolvedSwing"> & Partial<Pick<IMassWorld, "fine">>,
): readonly number[] {
  if (part >= end - begin) return [];
  // joinSeconds cannot record calculated samples at or below the
  // precision of the acceleration. Skip whole periods of the sampling
  // grid when calculating their indices, before allocating any spans.
  const resolution = Math.max(
    fine,
    near,
    Number.EPSILON * Math.max(Math.abs(begin), Math.abs(end)),
  );
  const spacing = Math.max(resolution, (end - begin) / 65536);
  const step = part > spacing ? part : part * (Math.floor(spacing / part) + 1);
  const count = Math.ceil((end - begin) / step);
  if (count >= 1 && count <= 65536) {
    if (part <= spacing) unresolvedSwing?.(begin, end, part);
    const knots: number[] = [];
    for (let index = 1; index < count; ++index) {
      const second = begin + index * step;
      if (second > (knots.at(-1) ??
        begin) + near && second < end - near)
        knots.push(second);
    }
    return knots;
  }
  unresolvedSwing?.(begin, end, part);
  return [];
}
