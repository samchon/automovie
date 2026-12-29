/**
 * Read the ordered vertices of one region. Build the index on first use
 * so an inspection without a pressure witness never scans the skin.
 */
export function humanRegionMembers(vertexRegions: ArrayLike<number>): (region: number) => readonly number[] {
  let groups: Map<number, number[]> | undefined;
  return (region) => {
    if (!groups) {
      groups = new Map();
      for (let i = 0; i < vertexRegions.length; ++i) {
        const number = vertexRegions[i]!;
        const vertices = groups.get(number);
        if (vertices) vertices.push(i);
        else groups.set(number, [i]);
      }
    }
    return groups.get(region) ?? [];
  };
}
