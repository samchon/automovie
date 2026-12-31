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
  return (u: number, v: number): number => {
    const left: number = Math.floor(u / sx) + padX - 1;
    const top: number = Math.floor(v / sy) + padY - 1;
    let near: number = Infinity;
    let next: number = Infinity;
    let weight: number = 0;
    for (let row: number = top * stride + 3 * left, end: number = row + 3 * stride;
      row < end; row += stride) {
      for (let p: number = row; p < row + 9; p += 3) {
        const dx: number = sites[p]! - u;
        const dy: number = sites[p + 1]! - v;
        const d: number = dx * dx + dy * dy;
        if (d < near) {
          next = near;
          near = d;
          weight = sites[p + 2]!;
        } else if (d < next) next = d;
      }
    }
    const edge: number = (Math.sqrt(next) - Math.sqrt(near)) / width;
    return depth * weight * fadeHumanRelief(edge * edge);
  };
}
