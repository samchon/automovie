/** Enumerate vertex pairs in nested-loop order, including the sole point of a singleton. */
export function vertexPairs(count: number): [number, number][] {
  if (count === 1) return [[0, 0]];
  const pairs: [number, number][] = [];
  for (let i: number = 0; i < count - 1; i++)
    for (let j: number = i + 1; j < count; j++) pairs.push([i, j]);
  return pairs;
}
