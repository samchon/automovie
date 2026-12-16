/** Check both serialized angles and shader cutoff cosines after narrowing. */
export function fitsGltfSpot(outer: number, inner: number): boolean {
  return outer > 0 && outer <= Math.PI / 2 && Math.fround(inner) < Math.fround(outer)
    && Math.fround(Math.cos(inner)) > Math.fround(Math.cos(outer))
    && Math.fround(Math.cos(Math.fround(inner))) > Math.fround(Math.cos(Math.fround(outer)));
}
