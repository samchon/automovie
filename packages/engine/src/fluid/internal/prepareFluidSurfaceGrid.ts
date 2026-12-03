import type { IAutoMovieFluidDomain } from "@automovie/interface";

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
    columns: prepareAxis(columns, cellX, origin.x, 1),
    rows: prepareAxis(rows, cellZ, origin.z, columns),
    quads,
  };
}

/** Fixed inputs shared by all surface reads of an admitted fluid domain. */
interface IFluidSurfaceGrid {
  readonly domain: string;
  readonly originY: number;
  readonly bed: readonly number[];
  readonly dry: number;
  readonly columns: readonly IFluidSurfaceAxisCell[];
  readonly rows: readonly IFluidSurfaceAxisCell[];
  readonly quads: readonly number[];
}

/** A cell centre and its finite-difference stencil on a single grid axis. */
interface IFluidSurfaceAxisCell {
  readonly offset: number;
  readonly center: number;
  readonly uv: number;
  readonly before: number;
  readonly after: number;
  readonly span: number;
}

/** Store one-sided edge stencils and central interior stencils for an axis. */
function prepareAxis(
  count: number,
  spacing: number,
  origin: number,
  stride: number,
): IFluidSurfaceAxisCell[] {
  const cells: IFluidSurfaceAxisCell[] = [];
  for (let index: number = 0; index < count; ++index) {
    const before: number = index > 0 ? index - 1 : index;
    const after: number = index + 1 < count ? index + 1 : index;
    cells.push({
      offset: index * stride,
      center: origin + (index + 0.5) * spacing,
      uv: count > 1 ? index / (count - 1) : 0,
      before: before * stride,
      after: after * stride,
      span: (after - before) * spacing,
    });
  }
  return cells;
}
