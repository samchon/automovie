import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { limitSubdivisionTopologyRows } from "./limitSubdivisionTopologyRows";

/**
 * Largest distance of a level's vertices from their limits, metres.
 *
 * It falls to about a quarter with each refinement of a smooth region. A
 * distance within the rounding of the weighted sums is zero.
 */
export function missSubdivisionLimit(
  topology: IAutoMovieSubdivisionTopology,
  rows: ISubdivisionStencilRows,
  cage: readonly number[],
): number {
  const limits: ISubdivisionStencilRows = limitSubdivisionTopologyRows(
    topology,
    rows,
  );
  const most: number = cage.reduce(
    (largest: number, x: number): number => Math.max(largest, Math.abs(x)),
    0,
  );
  const rounding: number = roundingBound(4 * rows.columnCount, most);
  let miss: number = 0;
  for (let v: number = 0; v < topology.vertexCount; ++v)
    miss = Math.max(
      miss,
      Math.hypot(
        ...[0, 1, 2].map(
          (axis: number): number => read(rows, v, axis) - read(limits, v, axis),
        ),
      ),
    );
  return miss <= rounding ? 0 : miss;

  function read(
    table: ISubdivisionStencilRows,
    row: number,
    axis: number,
  ): number {
    let sum: number = 0;
    for (let k: number = table.offsets[row]!; k < table.offsets[row + 1]!; ++k)
      sum += table.weights[k]! * cage[3 * table.indices[k]! + axis]!;
    return sum;
  }
}
