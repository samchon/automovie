import type {
  IAutoMovieFootprintRing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";

/** Prepare the interior column mask of a simple rectilinear lattice outline. */
export function prepareGroundImprintGrid(
  outline: readonly IAutoMovieVector3[],
  spacing: number,
): IGridFootprint | null {
  const first: IAutoMovieVector3 | undefined = outline[0];
  if (first === undefined) return null;
  const originX: number = Math.round(first.x / spacing);
  const originZ: number = Math.round(first.z / spacing);
  const points: IAutoMovieVector3[] = [];
  for (const point of outline) {
    const x: number = Math.round(point.x / spacing);
    const z: number = Math.round(point.z / spacing);
    if (
      !Number.isSafeInteger(x) ||
      !Number.isSafeInteger(z) ||
      !Number.isSafeInteger(x - originX) ||
      !Number.isSafeInteger(z - originZ) ||
      x * spacing !== point.x ||
      z * spacing !== point.z
    )
      return null;
    points.push({ x: x - originX, y: 0, z: z - originZ });
  }
  if (
    points.some((point: IAutoMovieVector3, index: number): boolean => {
      const next: IAutoMovieVector3 = points[(index + 1) % points.length]!;
      return point.x !== next.x && point.z !== next.z;
    })
  )
    return null;

  const ring: IAutoMovieFootprintRing =
    AutoMovieEngineSpace.footprintRing(points);
  const pieces: IAutoMovieVector3[][] =
    AutoMovieEngineSpace.footprintConvexPieces({ outer: ring, holes: [] });
  const grid: prepareGroundImprintGrid.IGroundImprintBounds[] = pieces.map(
    boundsOf,
  );
  // The slab edges use the admitted lattice X coordinates. Keep the pieces
  // starting at each edge in decomposition order.
  const starts: Map<number, prepareGroundImprintGrid.IGroundImprintBounds[]> =
    new Map();
  for (const part of grid) {
    const at: prepareGroundImprintGrid.IGroundImprintBounds[] | undefined =
      starts.get(part.left);
    if (at === undefined) starts.set(part.left, [part]);
    else at.push(part);
  }
  const nodes: prepareGroundImprintGrid.IGroundImprintBounds[] = [];
  for (const part of grid) {
    addNodes(part.left + 1, part.right - 1, part.near + 1, part.far - 1);
    const adjacent: readonly prepareGroundImprintGrid.IGroundImprintBounds[] | undefined =
      starts.get(part.right);
    if (adjacent === undefined) continue;
    for (const next of adjacent) {
      // At a slab join, an interior vertex has open coverage on both sides.
      addNodes(
        part.right,
        part.right,
        Math.max(part.near, next.near) + 1,
        Math.min(part.far, next.far) - 1,
      );
    }
  }
  if (nodes.length === 0) return null;

  const parts: prepareGroundImprintGrid.IGroundImprintBounds[] = grid.map(
    (part: prepareGroundImprintGrid.IGroundImprintBounds): prepareGroundImprintGrid.IGroundImprintBounds => ({
      left: (part.left + originX) * spacing,
      right: (part.right + originX) * spacing,
      near: (part.near + originZ) * spacing,
      far: (part.far + originZ) * spacing,
    }),
  );
  const bounds: prepareGroundImprintGrid.IGroundImprintBounds = boundsOf(
    outline,
  );
  const area: number = (Math.abs(ring.doubleArea) / 2) * spacing * spacing;
  return { bounds, parts, area, weight };

  function addNodes(left: number, right: number, near: number, far: number): void {
    if (left <= right && near <= far) nodes.push({ left, right, near, far });
  }

  function occupied(x: number, z: number): number {
    for (const { left, right, near, far } of nodes)
      if (left <= x && x <= right && near <= z && z <= far) return 1;
    return 0;
  }

  // Sample Sumner et al. §3.2's lowered interior columns with the same
  // bilinear reconstruction as the rectangular imprint.
  function weight(x: number, z: number): number {
    const i: number = Math.floor(x / spacing);
    const j: number = Math.floor(z / spacing);
    const column: number = i - originX;
    const row: number = j - originZ;
    const u: number = fraction(x, i);
    const v: number = fraction(z, j);
    // Two represented grid boundaries select one column of the mask.
    if ((u === 0 || u === 1) && (v === 0 || v === 1))
      return occupied(column + u, row + v);
    const near: number =
      (1 - u) * occupied(column, row) + u * occupied(column + 1, row);
    const far: number =
      (1 - u) * occupied(column, row + 1) + u * occupied(column + 1, row + 1);
    return (1 - v) * near + v * far;
  }

  /** Interpolate between represented grid coordinates, including exact vertices. */
  function fraction(point: number, index: number): number {
    const lower: number = index * spacing;
    if (point <= lower) return 0;
    const upper: number = (index + 1) * spacing;
    return point >= upper ? 1 : (point - lower) / (upper - lower);
  }
}

export namespace prepareGroundImprintGrid {
  /** Closed axis-aligned XZ bounds. */
  export interface IGroundImprintBounds {
    left: number;
    right: number;
    near: number;
    far: number;
  }
}

interface IGridFootprint {
  bounds: prepareGroundImprintGrid.IGroundImprintBounds;
  parts: readonly prepareGroundImprintGrid.IGroundImprintBounds[];
  area: number;
  weight: (x: number, z: number) => number;
}

function boundsOf(points: readonly IAutoMovieVector3[]): prepareGroundImprintGrid.IGroundImprintBounds {
  let left: number = Infinity;
  let right: number = -Infinity;
  let near: number = Infinity;
  let far: number = -Infinity;
  for (const { x, z } of points) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    near = Math.min(near, z);
    far = Math.max(far, z);
  }
  return { left, right, near, far };
}
