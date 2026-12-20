import type {
  IAutoMovieSubdivisionCrease,
  IAutoMovieSubdivisionStencil,
  IAutoMovieSubdivisionTopology,
} from "@automovie/interface";

import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { limitSubdivisionTopologyRows } from "./limitSubdivisionTopologyRows";
import { stencilSubdivisionGraphLimit } from "./stencilSubdivisionGraphLimit";

/**
 * Prepare Catmull-Clark limit stencils for a consistently wound quad cage.
 *
 * Without creases this uses the smooth and boundary masks of
 * `stencilSubdivisionGraphLimit`. With authored `creases`, it first admits the
 * cage with `admitSubdivisionCage` and composes the limit ring masks of
 * `limitSubdivisionTopologyRows`, so semi-sharp, sharp, corner and dart
 * vertices follow the same rules as `limitSubdivisionLevel`.
 */
export function stencilSubdivisionLimit(
  faces: ReadonlyArray<readonly number[]>,
  count: number,
  creases?: readonly IAutoMovieSubdivisionCrease[],
): IAutoMovieSubdivisionStencil {
  if (creases === undefined || creases.length === 0)
    return stencilSubdivisionGraphLimit(faces, count);
  const level = admitSubdivisionCage({
    positions: new Array<number>(3 * count).fill(0),
    faces,
    creases,
  });
  const topology: IAutoMovieSubdivisionTopology = level.topology;
  const sourceRows: Array<Map<number, number>> = Array.from(
    { length: count },
    (_: unknown, i: number): Map<number, number> => new Map([[i, 1]]),
  );
  const rows: Array<Map<number, number>> = limitSubdivisionTopologyRows(
    topology,
    sourceRows,
  );
  const offsets: Int32Array = new Int32Array(count + 1);
  const indices: number[] = [];
  const weights: number[] = [];
  rows.forEach((row: ReadonlyMap<number, number>, i: number): void => {
    for (const [index, weight] of row)
      if (weight !== 0) {
        indices.push(index);
        weights.push(weight);
      }
    offsets[i + 1] = indices.length;
  });
  return {
    count,
    offsets,
    indices: Int32Array.from(indices),
    weights: Float64Array.from(weights),
  };
}
