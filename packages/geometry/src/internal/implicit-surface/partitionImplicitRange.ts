import type { IImplicitWorkRange } from "./IImplicitWorkRange";

/**
 * Share `count` items among consecutive ranges as evenly as whole items allow.
 *
 * Each range takes its part of what is left, rounded up, so sizes differ by at
 * most one item and the larger ranges come first.
 *
 * @param count Items to share.
 * @param maxRanges Most ranges, at least one.
 * @param minGrain Fewest items worth a range of their own, at least one.
 */
export function partitionImplicitRange(
  count: number,
  maxRanges: number,
  minGrain: number = 1,
): IImplicitWorkRange[] {
  if (count <= 0) return [];
  const worth: number = Math.floor(count / Math.max(1, Math.floor(minGrain)));
  const ranges: IImplicitWorkRange[] = [];
  let start: number = 0;
  for (
    let left: number = Math.max(1, Math.min(Math.floor(maxRanges), worth));
    left > 0;
    --left
  ) {
    const end: number = start + Math.ceil((count - start) / left);
    ranges.push({ start, end });
    start = end;
  }
  return ranges;
}
