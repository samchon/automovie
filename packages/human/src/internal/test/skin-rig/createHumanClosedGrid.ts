/**
 * Closed triangle grid whose rows and columns wrap around.
 *
 * Vertex `row * size + column` lies at height `row` and lateral place `column`,
 * in millimetres.
 */
export function createHumanClosedGrid(size: number): { positions: Float64Array; indices: Uint32Array } {
  const positions: Float64Array = new Float64Array(3 * size * size);
  const indices: number[] = [];
  const at = (row: number, column: number): number => (row % size) * size + column % size;
  for (let row = 0; row < size; ++row)
    for (let column = 0; column < size; ++column) {
      positions[3 * at(row, column) + 1] = row / 1000;
      positions[3 * at(row, column) + 2] = column / 1000;
      const [a, b, c, d] = [at(row, column), at(row, column + 1), at(row + 1, column + 1), at(row + 1, column)];
      indices.push(a, b, c, a, c, d);
    }
  return { positions, indices: Uint32Array.from(indices) };
}
