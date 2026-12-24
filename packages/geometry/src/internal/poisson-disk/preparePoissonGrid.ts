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
  /** Side of a cell. */
  readonly cell: number;
  readonly columns: number;
  readonly rows: number;
  add(point: IAutoMovieVector2, index: number): void;
  /** Whether a place keeps the distance from every point. */
  free(point: IAutoMovieVector2, points: readonly IAutoMovieVector2[]): boolean;
  /** Whether one point stands nearer than the distance to all of a rectangle inside one cell. */
  covers(
    middle: IAutoMovieVector2,
    halfX: number,
    halfY: number,
    points: readonly IAutoMovieVector2[],
  ): boolean;
} {
  const { min, max, distance } = props;
  const reach: number = distance * distance;
  const cell: number = distance / Math.SQRT2;
  const columns: number = Math.floor((max.x - min.x) / cell) + 1;
  const rows: number = Math.floor((max.y - min.y) / cell) + 1;
  // An entry is one above the point's index: 0 is an empty cell.
  const all: Uint32Array | null = props.dense
    ? new Uint32Array(columns * rows)
    : null;
  const taken: Map<number, number> = new Map();
  const read = (at: number): number => all === null
    ? (taken.get(at) ?? 0)
    : all[at]!;
  return {
    cell,
    columns,
    rows,
    add: (point, index) => {
      const at: number = Math.floor((point.y - min.y) / cell) * columns + Math.floor((point.x - min.x) / cell);
      if (all === null) taken.set(at, index + 1);
      else all[at] = index + 1;
    },
    free: ({ x, y }, points) => {
      const column: number = Math.floor((x - min.x) / cell);
      const row: number = Math.floor((y - min.y) / cell);
      return read(row * columns + column) === 0 && !meets(x, y, 0, 0, points);
    },
    covers: ({ x, y }, halfX, halfY, points) => meets(x, y, halfX, halfY, points),
  };

  /** Whether a point stands nearer than the distance to the farthest corner of a rectangle about a place. */
  function meets(
    x: number,
    y: number,
    halfX: number,
    halfY: number,
    points: readonly IAutoMovieVector2[],
  ): boolean {
    const column: number = Math.floor((x - min.x) / cell);
    const row: number = Math.floor((y - min.y) / cell);
    for (
      let j: number = Math.max(0, row - 2);
      j <= Math.min(rows - 1, row + 2);
      ++j
    )
      for (
        let i: number = Math.max(0, column - 2);
        i <= Math.min(columns - 1, column + 2);
        ++i
      ) {
        const other: number = read(j * columns + i);
        if (other === 0) continue;
        const point: IAutoMovieVector2 = points[other - 1]!;
        const dx: number = Math.abs(point.x - x) + halfX;
        const dy: number = Math.abs(point.y - y) + halfY;
        if (dx * dx + dy * dy < reach) return true;
      }
    return false;
  }
}
