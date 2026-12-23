import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Join boundaries that meet up to rounding.
 *
 * A mesh of this size welds corners within `weldDistance`, so a gap or an
 * overlap below it would be a crack of no width. A corner that close to an
 * earlier corner takes its place, and a corner that close to an edge is
 * inserted into that edge.
 */
export function joinCloseCorners(
  rings: readonly (readonly IAutoMovieProfilePoint[])[],
): IAutoMovieProfilePoint[][] {
  let reach: number = 0;
  for (const ring of rings)
    for (const { x, y } of ring) reach = Math.max(reach, Math.abs(x), Math.abs(y));
  const near: number = weldDistance(reach);
  const corners: IAutoMovieProfilePoint[] = [];
  const joined: IAutoMovieProfilePoint[][] = rings.map(
    (ring: readonly IAutoMovieProfilePoint[]): IAutoMovieProfilePoint[] =>
      ring.map((point: IAutoMovieProfilePoint): IAutoMovieProfilePoint => {
        const known: IAutoMovieProfilePoint | undefined = corners.find(
          (corner: IAutoMovieProfilePoint): boolean =>
            Math.hypot(corner.x - point.x, corner.y - point.y) <= near,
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
                    near * length,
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
