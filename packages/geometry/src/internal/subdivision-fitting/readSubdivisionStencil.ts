import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";

/** One row of a stencil table, as the weight of each column that it names. */
export function readSubdivisionStencil(
  rows: ISubdivisionStencilRows,
  row: number,
): Map<number, number> {
  const terms: Map<number, number> = new Map();
  for (let k: number = rows.offsets[row]!; k < rows.offsets[row + 1]!; ++k)
    terms.set(rows.indices[k]!, rows.weights[k]!);
  return terms;
}
