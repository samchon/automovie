/**
 * Preserve existing fresh tuple output after the entire shared enumeration
 * finishes.
 */
export function pairBilinearAngles(
  flat: number[] | null,
): [number, number][] | null {
  if (flat === null) return null;
  const pairs: [number, number][] = [];
  for (let offset: number = 0; offset < flat.length; offset += 2)
    pairs.push([flat[offset]!, flat[offset + 1]!]);
  return pairs;
}
