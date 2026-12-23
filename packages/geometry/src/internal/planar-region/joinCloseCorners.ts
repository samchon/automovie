import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";

/**
 * Join boundaries that meet up to rounding.
 *
 * A mesh holds corners within one weld cell for one corner, so a gap or an
 * overlap below it would be a crack of no width. A corner within a cell of an
 * earlier corner takes its place, and a corner within a cell of an edge is
 * inserted into that edge.
 */
export function joinCloseCorners(
  rings: readonly (readonly IAutoMovieProfilePoint[])[],
): IAutoMovieProfilePoint[][] {
  const cell: number = 1 / AutoMovieGeometryMeshWeldGrid;
  const corners: IAutoMovieProfilePoint[] = [];
  const joined: IAutoMovieProfilePoint[][] = rings.map(
    (ring: readonly IAutoMovieProfilePoint[]): IAutoMovieProfilePoint[] =>
      ring.map((point: IAutoMovieProfilePoint): IAutoMovieProfilePoint => {
        const known: IAutoMovieProfilePoint | undefined = corners.find(
          (corner: IAutoMovieProfilePoint): boolean =>
            Math.hypot(corner.x - point.x, corner.y - point.y) <= cell,
        );
        if (known !== undefined) return known;
        corners.push(point);
        return point;
      }),
  );
  return joined.map(
    (ring: IAutoMovieProfilePoint[]): IAutoMovieProfilePoint[] =>
      ring.flatMap(
        (
          from: IAutoMovieProfilePoint,
          index: number,
        ): IAutoMovieProfilePoint[] => {
          const to: IAutoMovieProfilePoint = ring[(index + 1) % ring.length]!;
          const x: number = to.x - from.x;
          const y: number = to.y - from.y;
          const length: number = Math.hypot(x, y);
          if (length === 0) return [];
          const along = (point: IAutoMovieProfilePoint): number =>
            ((point.x - from.x) * x + (point.y - from.y) * y) / length;
          return [
            from,
            ...corners
              .filter(
                (point: IAutoMovieProfilePoint): boolean =>
                  point !== from &&
                  point !== to &&
                  along(point) > 0 &&
                  along(point) < length &&
                  Math.abs((point.x - from.x) * y - (point.y - from.y) * x) <=
                    cell * length,
              )
              .sort(
                (
                  a: IAutoMovieProfilePoint,
                  b: IAutoMovieProfilePoint,
                ): number => along(a) - along(b),
              ),
          ];
        },
      ),
  );
}
