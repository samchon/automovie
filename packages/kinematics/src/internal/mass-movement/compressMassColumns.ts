import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import { prepareMassCsc } from "./prepareMassCsc";

/** Put entries `[row, column, value]` into compressed columns, adding those of one place in declared order. */
export function compressMassColumns(
  rows: number,
  columns: number,
  entries: readonly (readonly [row: number, column: number, value: number])[],
): AutoMovieGeometrySparseQuadratic.IMatrix {
  const count: number = entries.length;
  const entryRows: Int32Array = new Int32Array(count);
  const entryCols: Int32Array = new Int32Array(count);
  const entryVals: Float64Array = new Float64Array(count);
  for (let k: number = 0; k < count; ++k) {
    const [row, column, value] = entries[k]!;
    entryRows[k] = row;
    entryCols[k] = column;
    entryVals[k] = value;
  }
  return prepareMassCsc(rows, columns, entryRows, entryCols, entryVals, count)
    .matrix;
}
