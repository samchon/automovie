import type { ICutRun } from "./ICutRun";

/**
 * Subdivide an open run between its stations. It comes after every line and
 * seam has set its own, so no regular station lands beside one of those.
 */
export function cutOpening(
  { edge, stations, length, spacing = Infinity }: ICutRun,
): void {
  if (!edge.opening) return;
  let start: number = 0;
  for (
    const end of
    [...stations.keys()].sort((a: number, b: number): number => a - b)
  ) {
    const count: number = Math.ceil((end - start) * length / spacing);
    if (count >= 0xffffffff) throw new RangeError("Too many opening stations");
    for (let j: number = 1; j < count; ++j)
      stations.set(start + (end - start) * (j / count), { index: -1 });
    start = end;
  }
}
