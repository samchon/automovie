/**
 * Two flat lips that meet at the corners of the mouth, metres.
 *
 * Each lip is a sheet of rows 2 mm apart from its free edge outward, 50 mm wide
 * in columns of 2.5 mm. The opening between the edges is 2 mm in the middle. The two
 * share the vertex of each corner, which is the upper lip's.
 */
export function createHumanLipSheets(edge: (z: number, side: 1 | -1) => number = (z): number =>
  0.001 * (1 - (z / 0.025) * (z / 0.025))): {
    positions: number[];
    indices: number[];
    rimSides: Int8Array;
    /** How many vertices there are. */
    count: number;
    /** The first vertex that is the lower lip's alone. */
    lower: number;
    /** Vertex of a lip's row and column. */
    at: (side: 1 | -1, row: number, column: number) => number;
    rows: number;
    columns: number;
  } {
  const rows: number = 13;
  const columns: number = 21;
  const lower: number = rows * columns;
  const isCorner = (row: number, column: number): boolean => row === 0 && column % (columns - 1) === 0;
  const at = (side: 1 | -1, row: number, column: number): number =>
    side > 0 || isCorner(row, column)
      ? row * columns + column
      : lower + row * columns + column - (row === 0 ? 1 : 2);
  const positions: number[] = [];
  const indices: number[] = [];
  for (const side of [1, -1] as const)
    for (let row: number = 0; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const z: number = 0.0025 * (column - 10);
        const height: number = Math.abs(z) === 0.025 ? 0 : edge(z, side);
        if (side > 0 || !isCorner(row, column)) positions.push(0, side * (height + 0.002 * row), z);
        if (row === 0 || column === 0) continue;
        const [a, b, c, d]: number[] = [
          at(side, row - 1, column - 1), at(side, row - 1, column), at(side, row, column), at(side, row, column - 1),
        ];
        indices.push(a!, b!, c!, a!, c!, d!);
      }
  const count: number = positions.length / 3;
  const rimSides: Int8Array = new Int8Array(count);
  for (let column: number = 0; column < columns; ++column) {
    rimSides[at(-1, 0, column)] = -1;
    rimSides[at(1, 0, column)] = 1;
  }
  return { positions, indices, rimSides, count, lower, at, rows, columns };
}
