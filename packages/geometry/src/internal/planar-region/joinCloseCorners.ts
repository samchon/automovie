import type { IAutoMovieVector2 } from "@automovie/interface";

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
  rings: readonly (readonly IAutoMovieVector2[])[],
): IAutoMovieVector2[][] {
  let reach: number = 0;
  for (const ring of rings)
    for (const { x, y } of ring)
      reach =
      Math.max(reach, Math.abs(x), Math.abs(y));
  const near: number = weldDistance(reach);
  const corners: IAutoMovieVector2[] = [];
  const joined: IAutoMovieVector2[][] = rings.map(
    (ring: readonly IAutoMovieVector2[]): IAutoMovieVector2[] =>
      ring.map((point: IAutoMovieVector2): IAutoMovieVector2 => {
        const known: IAutoMovieVector2 | undefined = corners.find(
          (corner: IAutoMovieVector2): boolean =>
            Math.hypot(corner.x - point.x, corner.y - point.y) <= near,
        );
        if (known !== undefined) return known;
        corners.push(point);
        return point;
      }),
  );
  return joined.map(
    (ring: IAutoMovieVector2[]): IAutoMovieVector2[] =>
      ring.flatMap(
        (
          from: IAutoMovieVector2,
          index: number,
        ): IAutoMovieVector2[] => {
          const to: IAutoMovieVector2 = ring[(index + 1) % ring.length]!;
          const x: number = to.x - from.x;
          const y: number = to.y - from.y;
          const length: number = Math.hypot(x, y);
          if (length === 0) return [];
          const along = (point: IAutoMovieVector2): number =>
            ((point.x - from.x) * x + (point.y - from.y) * y) / length;
          return [
            from,
            ...corners
              .filter(
                (point: IAutoMovieVector2): boolean =>
                  point !== from &&
                  point !== to &&
                  along(point) > 0 &&
                  along(point) < length &&
                  Math.abs((point.x - from.x) * y - (point.y - from.y) * x) <=
                    near * length,
              )
              .sort(
                (
                  a: IAutoMovieVector2,
                  b: IAutoMovieVector2,
                ): number => along(a) - along(b),
              ),
          ];
        },
      ),
  );
}
