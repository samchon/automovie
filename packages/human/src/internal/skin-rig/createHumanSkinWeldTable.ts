/** Keep linear probing below half occupancy, with a power-of-two mask. */
export function createHumanSkinWeldTable(vertexCount: number): Int32Array {
  let capacity: number = 1;
  while (capacity < 2 * vertexCount) capacity *= 2;
  return new Int32Array(capacity);
}
