import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";

/** The table whose every row is its own column. */
export function identitySubdivisionStencils(
  count: number,
): ISubdivisionStencilRows {
  return {
    rowCount: count,
    columnCount: count,
    offsets: Int32Array.from({ length: count + 1 }, (_, i: number) => i),
    indices: Int32Array.from({ length: count }, (_, i: number) => i),
    weights: new Float64Array(count).fill(1),
  };
}
