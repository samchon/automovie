import type { AutoMovieGeometrySparseQuadratic } from "@automovie/geometry";

/** Scale each row by its largest coefficient before summing its squared entries. */
export function measureSupportRowSizes(
  { rows, columns, start, index, value }: AutoMovieGeometrySparseQuadratic.IMatrix,
): { readonly most: Float64Array; readonly length: Float64Array } {
  const most = new Float64Array(rows);
  const end = start[columns]!;
  for (let at = 0; at < end; ++at)
    most[index[at]!] = Math.max(most[index[at]!]!, Math.abs(value[at]!));
  const length = new Float64Array(rows);
  for (let at = 0; at < end; ++at) {
    const row = index[at]!;
    if (most[row] === 0) continue;
    const share = value[at]! / most[row]!;
    length[row] = length[row]! + share * share;
  }
  for (let row = 0; row < rows; ++row)
    length[row] = most[row]! * Math.sqrt(length[row]!);
  return { most, length };
}
