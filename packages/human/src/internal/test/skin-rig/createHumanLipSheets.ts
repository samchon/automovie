/**
 * Two flat lips that meet at the corners of the mouth, metres.
 *
 * Each lip is a sheet of rows 2 mm apart from its free edge outward, 50 mm wide
 * in columns of 2.5 mm. The opening between the edges is 2 mm in the middle.
 */
export function createHumanLipSheets(edge: (z: number, side: 1 | -1) => number = (z): number =>
  0.001 * (1 - (z / 0.025) ** 2)): {
    positions: number[];
    indices: number[];
    coincident: Int32Array;
    rimSides: Int8Array;
    /** Vertex of a lip's row and column. */
    at: (side: 1 | -1, row: number, column: number) => number;
    rows: number;
    columns: number;
  } {
  const rows: number = 13;
  const columns: number = 21;
  const at = (side: 1 | -1, row: number, column: number): number =>
    (side > 0 ? 0 : rows * columns) + row * columns + column;
  const positions: number[] = [];
  const indices: number[] = [];
  for (const side of [1, -1] as const)
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const z: number = 0.0025 * (column - 10);
        const height: number = Math.abs(z) === 0.025 ? 0 : edge(z, side);
        positions.push(0, side * (height + 0.002 * row), z);
        if (row === 0 || column === 0) continue;
        const [a, b, c, d]: number[] = [
          at(side, row - 1, column - 1), at(side, row - 1, column), at(side, row, column), at(side, row, column - 1),
        ];
        indices.push(a!, b!, c!, a!, c!, d!);
      }
  const coincident: Int32Array = Int32Array.from({ length: 2 * rows * columns }, (_, v: number): number => v);
  const rimSides: Int8Array = new Int8Array(coincident.length);
  for (let column: number = 0; column < columns; ++column) {
    rimSides[at(1, 0, column)] = 1;
    rimSides[at(-1, 0, column)] = -1;
  }
  for (const column of [0, columns - 1]) coincident[at(-1, 0, column)] = at(1, 0, column);
  return { positions, indices, coincident, rimSides, at, rows, columns };
}
