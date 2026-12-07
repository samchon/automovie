/**
 * Select a representable section at the boundary of a monotone support
 * domain.
 *
 * @param maximum Authored positive section cap in metres.
 * @param fits Analytic whole-assembly support predicate, including the
 *   zero-radius limit.
 * @returns A positive finite radius; the caller emits that same construction.
 * @throws {RangeError} If no positive representable section fits.
 */
export function radiusSiegeClearance(
  maximum: number,
  fits: (radiusSiegeClearance: number) => boolean,
): number {
  if (maximum <= 0 || !fits(0))
    throw new RangeError(
      "Siege centreline/cord domain cannot clear the declared floor",
    );
  if (fits(maximum)) return maximum;
  // Nonnegative binary64 bit patterns order their values, so this bisects
  // whole bit ranges; it is not the one-step `adjacentFloat64` neighbour.
  const view: DataView = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, maximum, false);
  let low: bigint = 0n;
  let high: bigint = view.getBigUint64(0, false);
  while (high - low > 1n) {
    const middle: bigint = (low + high) / 2n;
    view.setBigUint64(0, middle, false);
    if (fits(view.getFloat64(0, false))) low = middle;
    else high = middle;
  }
  view.setBigUint64(0, low, false);
  const result: number = view.getFloat64(0, false);
  if (result <= 0 || !fits(result))
    throw new RangeError("No representable siege section clears the floor");
  return result;
}
