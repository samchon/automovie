import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutLength } from "./cutLength";
import { cutStation } from "./cutStation";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Find the place of a panel's stitch loop that is nearest to a point.
 *
 * @returns The distance in metres, and the place with its run and its share of
 *   that run's length. A corner has a share of exactly 0 or 1.
 */
export function cutNearest(
  panel: Pick<IAutoMovieGarmentPanel, "edges">,
  p: IAutoMovieVector2,
  near: number,
): { gap: number; run: string; share: number; place: IAutoMovieVector2 } {
  let nearest: { gap: number; run: string; share: number; place: IAutoMovieVector2 } =
    { gap: Infinity, run: "", share: 0, place: p };
  for (const edge of panel.edges) {
    const length: number = cutLength(edge.points);
    let distance: number = 0;
    for (let i: number = 1; i < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      const chord: number = hypotBinary64(x, y);
      const t: number = Math.max(
        0,
        Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (chord * chord)),
      );
      const gap: number = hypotBinary64(p.x - a.x - x * t, p.y - a.y - y * t);
      if (gap < nearest.gap) {
        const at: number = distance + chord * t;
        const share: number = at <= 2 * near
          ? 0
          : length - at <= 2 * near
            ? 1
            : at / length;
        nearest = { gap, run: edge.id, share, place: share === 0 ? edge.points[0]!
          : share === 1 ? edge.points[edge.points.length - 1]! : cutStation(edge.points, share * length) };
      }
      distance += chord;
    }
  }
  return nearest;
}
