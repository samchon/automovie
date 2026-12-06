import type { IAutoMovieFluidDomain } from "@automovie/interface";

import type { IFluidSurfaceGrid } from "./IFluidSurfaceGrid";
import { prepareFluidSurfaceAxis } from "./prepareFluidSurfaceAxis";

/** Compute the fixed axis data and the corners of each nonsolid quad. */
export function prepareFluidSurfaceGrid(
  domain: IAutoMovieFluidDomain,
): IFluidSurfaceGrid {
  const { columns, rows, origin, cellX, cellZ }: IAutoMovieFluidDomain["grid"] =
    domain.grid;
  const solid: readonly boolean[] = domain.solid;
  const quads: number[] = [];
  for (let row: number = 0; row + 1 < rows; ++row)
    for (let column: number = 0; column + 1 < columns; ++column) {
      const here: number = row * columns + column;
      const east: number = here + 1;
      const north: number = here + columns;
      const corner: number = north + 1;
      if (
        solid[here] === false &&
        solid[east] === false &&
        solid[north] === false &&
        solid[corner] === false
      )
        quads.push(here, east, north, corner);
    }

  return {
    domain: domain.id,
    originY: origin.y,
    bed: domain.bed,
    dry: domain.solver.dryDepth,
    columns: prepareFluidSurfaceAxis(columns, cellX, origin.x, 1),
    rows: prepareFluidSurfaceAxis(rows, cellZ, origin.z, columns),
    quads,
  };
}
