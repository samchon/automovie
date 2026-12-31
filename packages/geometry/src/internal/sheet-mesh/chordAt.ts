import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a line of constant `z` enters and leaves a convex outline. */
export function chordAt(
  corners: readonly IAutoMovieVector3[],
  z: number,
): readonly [number, number] {
  let low: number = Infinity;
  let high: number = -Infinity;
  for (const [index, a] of corners.entries()) {
    const b: IAutoMovieVector3 = corners[(index + 1) % corners.length]!;
    if (Math.min(a.z, b.z) > z || Math.max(a.z, b.z) < z) continue;
    const ends: readonly number[] =
      a.z === b.z
        ? [a.x, b.x]
        : [a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)];
    low = Math.min(low, ...ends);
    high = Math.max(high, ...ends);
  }
  return [low, high];
}
