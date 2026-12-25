import type { IAutoMovieBicubicAtlas64 } from "@automovie/interface";

/**
 * Patch side that owns the boundary point (u, v), or -1 inside the patch. At a
 * corner, a side with a stated normal fan comes before one without.
 */
export function atlasSampleSide(
  occurrences: readonly (IAutoMovieBicubicAtlas64.IOccurrence | undefined)[],
  u: number,
  v: number,
): number {
  const sides: number[] = [
    v === 0 ? 0 : -1,
    u === 1 ? 1 : -1,
    v === 1 ? 2 : -1,
    u === 0 ? 3 : -1,
  ].filter((side: number): boolean => side >= 0);
  return (
    sides.find((side: number): boolean =>
      Boolean(occurrences[side]?.binding.normalFan),
    ) ??
    sides[0] ??
    -1
  );
}
