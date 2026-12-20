/**
 * Group nonnegative labels once in mesh order. Count first so each region
 * owns exactly one packed allocation, including regions with no vertices.
 */
export function collectImplicitMembers(
  vertexRegions: ArrayLike<number>,
  regionCount: number,
): Int32Array[] {
  const counts: Int32Array = new Int32Array(regionCount);
  for (let v: number = 0; v < vertexRegions.length; ++v) {
    const region: number = vertexRegions[v]!;
    if (region >= regionCount)
      throw new Error("Implicit contact vertex references an unknown region.");
    if (region >= 0) counts[region] = counts[region]! + 1;
  }
  const lists: Int32Array[] = Array.from(
    { length: regionCount },
    (_: unknown, r: number): Int32Array => new Int32Array(counts[r]!),
  );
  const cursors: Int32Array = new Int32Array(regionCount);
  for (let v: number = 0; v < vertexRegions.length; ++v) {
    const region: number = vertexRegions[v]!;
    if (region >= 0) lists[region]![cursors[region]!++] = v;
  }
  return lists;
}
