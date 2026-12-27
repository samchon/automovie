import { prepareSeamWeld } from "../mesh-topology/prepareSeamWeld";

/** Give a surface one corner for each place, so that it has no seam, and leave out triangles that lose an edge. */
export function weldSurface(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): { readonly positions: Float64Array; readonly indices: Uint32Array } {
  const places: number[] = [];
  const numberOf = prepareSeamWeld(positions.length / 3);
  const numbers: number[] = [];
  for (let first: number = 0; first < positions.length; first += 3) {
    const [x, y, z] = [
      positions[first]!,
      positions[first + 1]!,
      positions[first + 2]!,
    ];
    const number: number = numberOf(x, y, z);
    if (3 * number === places.length) places.push(x, y, z);
    numbers.push(number);
  }
  const kept: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [0, 1, 2].map(
      (side) => numbers[indices[first + side]!]!,
    ) as [number, number, number];
    if (a !== b && b !== c && c !== a) kept.push(a, b, c);
  }
  return {
    positions: Float64Array.from(places),
    indices: Uint32Array.from(kept),
  };
}
