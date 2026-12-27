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
  return parts.map(
    ({ share, volume }): number =>
      kilograms * ((share ?? volume / open) / whole),
  );
}
