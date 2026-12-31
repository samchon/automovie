/**
 * Kilograms of each part that takes of one mass, in the order of the parts.
 *
 * A part takes by its stated share. Those without one have one density and count as one
 * share of 1 together, which their volumes divide.
 *
 * @param parts Each part's share, or null where its volume decides.
 */
export function divideAllocated(
  parts: readonly { readonly share: number | null; readonly volume: number }[],
  kilograms: number,
): readonly number[] {
  let open: number = 0;
  for (const { share, volume } of parts) if (share === null) open += volume;
  let whole: number = open > 0 ? 1 : 0;
  for (const { share } of parts) whole += share ?? 0;
  // Scaling both sums independently preserves the one collective share
  // of all volume-weighted parts, even when either sum overflows.
  if (open === Infinity || whole === Infinity) {
    let unit = 1;
    let size = 1;
    for (const { share, volume } of parts) {
      if (share === null) size = Math.max(size, volume);
      else unit = Math.max(unit, share);
    }
    let volumeSum = 0;
    let shareSum = open > 0 ? 1 / unit : 0;
    for (const { share, volume } of parts) {
      if (share === null) volumeSum += volume / size;
      else shareSum += share / unit;
    }
    return parts.map(({ share, volume }) =>
      kilograms * ((share === null ? volume / size / volumeSum / unit : share / unit) / shareSum));
  }
  return parts.map(
    ({ share, volume }): number =>
      kilograms * ((share ?? volume / open) / whole),
  );
}
