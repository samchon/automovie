import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";

type Item = IAutoMovieGeometryPartCompiled.IMassItem;

/**
 * Only defer sums that cannot report an overflow, invalid weight or duplicate.
 * For at most 2^32 rows, masses in [2^-40,2^40], component magnitudes below
 * 2^40 and unit rotations, even the bound obtained by dividing the entire
 * first moment by the smallest mass is below 2^170 after both transforms.
 * Squaring this and summing the weighted shifts stays below 2^420.
 * Anything outside the sufficient bounds gets the usual full validation.
 */
export function deferredPartIds(
  items: readonly Item[],
  frames: ReadonlyMap<string, IAutoMovieTransform>,
): ReadonlySet<string> | undefined {
  const ids = new Set<string>();
  const bound = 0x100_0000_0000;
  for (const item of items) {
    if (ids.has(item.partId) || item.partId === "__proto__" ||
        item.mass < 1 / bound || item.mass > bound ||
        !small(item.localCom) || !small(item.inertia) || !rotation(item.localInertiaRotation))
      return undefined;
    ids.add(item.partId);
  }
  for (const frame of frames.values())
    if (!small(frame.translation) || !rotation(frame.rotation)) return undefined;
  return ids;

  function small({ x, y, z }: IAutoMovieVector3): boolean {
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= bound;
  }
  function rotation({ x, y, z, w }: IAutoMovieTransform["rotation"]): boolean {
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) <= 2;
  }
}
