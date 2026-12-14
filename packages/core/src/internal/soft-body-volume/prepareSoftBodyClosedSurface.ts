import type { IAutoMovieSoftPressure } from "@automovie/interface";

import type { ISoftBodyClosedSurface } from "./ISoftBodyClosedSurface";

/**
 * Prepare oriented triangle offsets for a wrapped lattice. Each tube end
 * closes with a fan about its row mean. A sphere uses those means as poles.
 */
export function prepareSoftBodyClosedSurface(
  columns: number,
  rows: number,
  closure: IAutoMovieSoftPressure["closure"],
): ISoftBodyClosedSurface {
  const particles: number = columns * rows;
  const faces: [number, number, number][] = [];
  function vertex(row: number, column: number): number {
    if (closure === "sphere") {
      if (row === 0) return 3 * particles;
      if (row === rows - 1) return 3 * (particles + 1);
    }
    return 3 * (row * columns + column);
  }

  for (let column: number = 0; column < columns; ++column) {
    const next: number = (column + 1) % columns;
    for (let row: number = 0; row + 1 < rows; ++row) {
      const a: number = vertex(row, column);
      const b: number = vertex(row, next);
      const c: number = vertex(row + 1, next);
      const d: number = vertex(row + 1, column);
      if (a !== b) faces.push([a, b, c]);
      if (c !== d) faces.push([a, c, d]);
    }
    if (closure === "tube") {
      faces.push([3 * particles, vertex(0, next), vertex(0, column)]);
      faces.push([
        3 * (particles + 1),
        vertex(rows - 1, column),
        vertex(rows - 1, next),
      ]);
    }
  }
  return { particles, columns, rows, faces };
}
