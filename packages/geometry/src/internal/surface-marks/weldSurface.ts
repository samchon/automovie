/** Metres within which two corners stand at one place. */
const SAME: number = 1e-6;

/** Give a surface one corner for each place, so that it has no seam, and leave out triangles that lose an edge. */
export function weldSurface(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): { readonly positions: Float64Array; readonly indices: Uint32Array } {
  const places: number[] = [];
  const known: Map<string, number> = new Map();
  const numbers: number[] = [];
  for (let first: number = 0; first < positions.length; first += 3) {
    const at: readonly number[] = [0, 1, 2].map((axis) => positions[first + axis]!);
    const key: string = at.map((value) => Math.round(value / SAME)).join(" ");
    let number: number | undefined = known.get(key);
    if (number === undefined) {
      number = known.size;
      known.set(key, number);
      places.push(...at);
    }
    numbers.push(number);
  }
  const kept: number[] = [];
  for (let first: number = 0; first < indices.length; first += 3) {
    const [a, b, c] = [0, 1, 2].map((side) => numbers[indices[first + side]!]!) as [number, number, number];
    if (a !== b && b !== c && c !== a) kept.push(a, b, c);
  }
  return { positions: Float64Array.from(places), indices: Uint32Array.from(kept) };
}
