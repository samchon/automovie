import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Cells over a rectangle that find the points near another one.
 *
 * A cell's diagonal is the least distance, so no cell holds two points, and a
 * point is compared with the cells up to two away.
 *
 * @param props.dense Whether the rectangle is going to be full, so that an array
 *   of all cells costs less than a table of the taken ones.
 */
export function preparePoissonGrid(props: {
  min: IAutoMovieVector2;
  max: IAutoMovieVector2;
  distance: number;
  dense: boolean;
}): {
  add(point: IAutoMovieVector2, index: number): void;
  free(point: IAutoMovieVector2, points: readonly IAutoMovieVector2[]): boolean;
} {
  const { min, max, distance } = props;
  const cell: number = distance / Math.SQRT2;
  const columns: number = Math.floor((max.x - min.x) / cell) + 1;
  const rows: number = Math.floor((max.y - min.y) / cell) + 1;
  // An entry is one above the point's index: 0 is an empty cell.
  const all: Uint32Array | null = props.dense ? new Uint32Array(columns * rows) : null;
  const taken: Map<number, number> = new Map();
  const read = (at: number): number => all === null ? (taken.get(at) ?? 0) : all[at]!;
  return {
    add: (point, index) => {
      const at: number = Math.floor((point.y - min.y) / cell) * columns + Math.floor((point.x - min.x) / cell);
      if (all === null) taken.set(at, index + 1);
      else all[at] = index + 1;
    },
    free: ({ x, y }, points) => {
      const column: number = Math.floor((x - min.x) / cell);
      const row: number = Math.floor((y - min.y) / cell);
      if (read(row * columns + column) !== 0) return false;
      for (let j: number = Math.max(0, row - 2); j <= Math.min(rows - 1, row + 2); ++j)
        for (let i: number = Math.max(0, column - 2); i <= Math.min(columns - 1, column + 2); ++i) {
          const other: number = read(j * columns + i);
          if (other !== 0 && Math.hypot(points[other - 1]!.x - x, points[other - 1]!.y - y) < distance)
            return false;
        }
      return true;
    },
  };
}
