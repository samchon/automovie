import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

import { prepareMassCsc } from "../mass-movement/prepareMassCsc";

/** Put entries `[row, column, value]` into compressed columns, adding those of one place in declared order. */
export function compressMassColumns(
  rows: number,
  columns: number,
  entries: readonly (readonly [row: number, column: number, value: number])[],
): AutoMovieGeometrySparseQuadratic.IMatrix {
  return prepareMassCsc(
    rows,
    columns,
    Int32Array.from(entries, ([row]) => row),
    Int32Array.from(entries, ([, column]) => column),
    Float64Array.from(entries, ([, , value]) => value),
    entries.length,
  ).matrix;
}
