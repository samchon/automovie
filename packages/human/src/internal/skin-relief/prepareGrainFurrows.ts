import { fadeHumanRelief } from "./fadeHumanRelief";

/**
 * Project the periodic sites once for the warped tile and its one-cell border.
 *
 * Apply the wrap to the site index alone. Translate the cell before scaling
 * to keep the rounding of positions on both sides of a seam.
 */
export function prepareGrainFurrows(
  cells: ArrayLike<number>,
  columns: number,
  rows: number,
  size: number,
  warpX: number,
  warpY: number,
  width: number,
  depth: number,
): (u: number, v: number) => number {
  const sx: number = size / columns;
  const sy: number = size / rows;
  const invSx: number = columns / size;
  const invSy: number = rows / size;
  const padX: number = 1 + Math.ceil(warpX / sx);
  const padY: number = 1 + Math.ceil(warpY / sy);
  const stride: number = 3 * (columns + 2 * padX);
  const sites: Float64Array = new Float64Array(stride * (rows + 2 * padY));
  for (let j: number = -padY, p: number = 0; j < rows + padY; ++j) {
    const base: number = columns * ((j + rows) % rows);
    for (let i: number = -padX; i < columns + padX; ++i) {
      const source: number = 3 * (base + (i + columns) % columns);
      sites[p++] = (i + cells[source]!) * sx;
      sites[p++] = (j + cells[source + 1]!) * sy;
      sites[p++] = cells[source + 2]!;
    }
  }
  // `fadeHumanRelief(edge^2)` returns exact 0 for `edge^2 >= 12.0625` (`edge >= 3.47312`).
  const cutoffSpan: number = 3.475 * width;
  const invWidth: number = 1 / width;
  const stride2: number = stride + stride;
  return function readGrainFurrow(u: number, v: number): number {
    const ux: number = u * invSx + padX;
    const vy: number = v * invSy + padY;
    const left: number = (ux >= 0 ? ux | 0 : Math.floor(ux)) - 1;
    const top: number = (vy >= 0 ? vy | 0 : Math.floor(vy)) - 1;
    let near: number = Infinity;
    let next: number = Infinity;
    let weight: number = 0;
    const r0: number = top * stride + 3 * left;
    const r1: number = r0 + stride;
    const r2: number = r0 + stride2;
    let dx: number;
    let dy: number;
    let d: number;

    dx = sites[r0]! - u; dy = sites[r0 + 1]! - v; d = dx * dx + dy * dy;
    near = d; weight = sites[r0 + 2]!;
    dx = sites[r0 + 3]! - u; dy = sites[r0 + 4]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r0 + 5]!; } else if (d < next) next = d;
    dx = sites[r0 + 6]! - u; dy = sites[r0 + 7]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r0 + 8]!; } else if (d < next) next = d;

    dx = sites[r1]! - u; dy = sites[r1 + 1]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r1 + 2]!; } else if (d < next) next = d;
    dx = sites[r1 + 3]! - u; dy = sites[r1 + 4]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r1 + 5]!; } else if (d < next) next = d;
    dx = sites[r1 + 6]! - u; dy = sites[r1 + 7]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r1 + 8]!; } else if (d < next) next = d;

    dx = sites[r2]! - u; dy = sites[r2 + 1]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r2 + 2]!; } else if (d < next) next = d;
    dx = sites[r2 + 3]! - u; dy = sites[r2 + 4]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r2 + 5]!; } else if (d < next) next = d;
    dx = sites[r2 + 6]! - u; dy = sites[r2 + 7]! - v; d = dx * dx + dy * dy;
    if (d < near) { next = near; near = d; weight = sites[r2 + 8]!; } else if (d < next) next = d;

    const sqrtNear: number = Math.sqrt(near);
    const maxNextSqrt: number = sqrtNear + cutoffSpan;
    if (next >= maxNextSqrt * maxNextSqrt) return 0;
    const edge: number = (Math.sqrt(next) - sqrtNear) * invWidth;
    return depth * weight * fadeHumanRelief(edge * edge);
  };
}
