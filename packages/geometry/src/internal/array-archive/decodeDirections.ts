/**
 * Give the unit directions of pairs on the square of an unfolded octahedron.
 *
 * It calculates in whole numbers up to the length, so the pairs that stand for the
 * same direction give the same bits.
 */
export function decodeDirections(pairs: Int16Array): Float32Array<ArrayBuffer> {
  const count: number = pairs.length / 2;
  const directions: Float32Array<ArrayBuffer> = new Float32Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const u: number = pairs[2 * i]!;
    const v: number = pairs[2 * i + 1]!;
    const z: number = 32767 - Math.abs(u) - Math.abs(v);
    const under: number = Math.max(0, -z);
    const x: number = u >= 0 ? u - under : u + under;
    const y: number = v >= 0 ? v - under : v + under;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    // A sum with zero keeps a negative zero out of the direction.
    directions[3 * i] = x / length + 0;
    directions[3 * i + 1] = y / length + 0;
    directions[3 * i + 2] = z / length + 0;
  }
  return directions;
}
