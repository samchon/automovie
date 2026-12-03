import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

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

/** Project one compatible solved state onto the prepared grid. */
export function sampleFluidSurfaceGrid(
  grid: IFluidSurfaceGrid,
  state: IAutoMovieFluidState,
): IAutoMovieFluidSurface {
  const { originY, bed, dry, columns, rows, quads }: IFluidSurfaceGrid = grid;
  const { depth, velocityX, velocityZ }: IAutoMovieFluidState = state;
  const elevation: Float64Array = new Float64Array(columns.length * rows.length);
  for (let cell: number = 0; cell < elevation.length; ++cell)
    elevation[cell] = bed[cell] + depth[cell];

  const positions: number[] = new Array<number>(elevation.length * 3);
  const normals: number[] = new Array<number>(positions.length);
  const uvs: number[] = new Array<number>(elevation.length * 2);
  const flow: number[] = new Array<number>(uvs.length);
  for (let rowIndex: number = 0; rowIndex < rows.length; ++rowIndex) {
    const row: IFluidSurfaceAxisCell = rows[rowIndex];
    const xFaceStart: number = row.offset + rowIndex;
    const northFaceStart: number = row.offset + columns.length;
    for (const column of columns) {
      const cell: number = row.offset + column.offset;
      const vectorOffset: number = cell * 3;
      const pairOffset: number = cell * 2;
      positions[vectorOffset] = column.center;
      positions[vectorOffset + 1] = originY + elevation[cell];
      positions[vectorOffset + 2] = row.center;
      const slopeX: number =
        columns.length === 1
          ? 0
          : (elevation[row.offset + column.after] -
              elevation[row.offset + column.before]) /
            column.span;
      const slopeZ: number =
        rows.length === 1
          ? 0
          : (elevation[row.after + column.offset] -
              elevation[row.before + column.offset]) /
            row.span;
      const length: number = Math.sqrt(slopeX * slopeX + 1 + slopeZ * slopeZ);
      normals[vectorOffset] = -slopeX / length;
      normals[vectorOffset + 1] = 1 / length;
      normals[vectorOffset + 2] = -slopeZ / length;
      uvs[pairOffset] = column.uv;
      uvs[pairOffset + 1] = row.uv;
      const westFace: number = xFaceStart + column.offset;
      flow[pairOffset] = (velocityX[westFace] + velocityX[westFace + 1]) / 2;
      flow[pairOffset + 1] =
        (velocityZ[cell] + velocityZ[northFaceStart + column.offset]) / 2;
    }
  }

  const indices: number[] = [];
  for (let slot: number = 0; slot < quads.length; slot += 4) {
    const here: number = quads[slot];
    const east: number = quads[slot + 1];
    const north: number = quads[slot + 2];
    const corner: number = quads[slot + 3];
    if (
      depth[here] > dry &&
      depth[east] > dry &&
      depth[north] > dry &&
      depth[corner] > dry
    )
      indices.push(here, north, east, east, north, corner);
  }

  const low: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const high: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const index of indices) {
    const x: number = positions[index * 3];
    const y: number = positions[index * 3 + 1];
    const z: number = positions[index * 3 + 2];
    low.x = Math.min(low.x, x);
    low.y = Math.min(low.y, y);
    low.z = Math.min(low.z, z);
    high.x = Math.max(high.x, x);
    high.y = Math.max(high.y, y);
    high.z = Math.max(high.z, z);
  }
  return {
    domain: grid.domain,
    step: state.step,
    mesh: { positions, normals, uvs, indices, skin: null },
    bounds: indices.length === 0 ? null : { min: low, max: high },
    flow,
  };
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
