import type { ICutRun } from "./ICutRun";
import { cutFree } from "./cutFree";

/**
 * Subdivide the open stretches of a run between its stations. It comes after every line and
 * seam has set its own, so no regular station lands beside one of those.
 */
export function cutOpening(
  { edge, stations, length, spacing = Infinity }: ICutRun,
): void {
  let start: number = 0;
  for (
    const end of
    [...stations.keys()].sort((a: number, b: number): number => a - b)
  ) {
    const count: number = cutFree(edge, (start + end) / 2) === undefined
      ? 0
      : Math.ceil((end - start) * length / spacing);
    if (count >= 0xffffffff) throw new RangeError("Too many opening stations");
    for (let j: number = 1; j < count; ++j)
      stations.set(start + (end - start) * (j / count), { index: -1 });
    start = end;
  }
}
