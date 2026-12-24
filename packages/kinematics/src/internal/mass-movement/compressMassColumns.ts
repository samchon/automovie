import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

/** Put entries `[row, column, value]` into compressed columns, adding those of one place. */
export function compressMassColumns(
  rows: number,
  columns: number,
  entries: readonly (readonly [row: number, column: number, value: number])[],
): AutoMovieGeometrySparseQuadratic.IMatrix {
  const sums: Map<number, number> = new Map();
  for (const [row, column, value] of entries) {
    const key: number = column * rows + row;
    sums.set(key, (sums.get(key) ?? 0) + value);
  }
  const start: number[] = new Array<number>(columns + 1).fill(0);
  const index: number[] = [];
  const value: number[] = [];
  for (const [key, sum] of [...sums].sort(([a], [b]) => a - b)) {
    start[Math.floor(key / rows) + 1]! += 1;
    index.push(key % rows);
    value.push(sum);
  }
  for (let column: number = 0; column < columns; ++column)
    start[column +
    1]! += start[column]!;
  return { rows, columns, start, index, value };
}
