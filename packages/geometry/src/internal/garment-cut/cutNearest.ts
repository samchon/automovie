import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { cutStation } from "./cutStation";
import { garmentSegmentShare } from "./garmentSegmentShare";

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
    let length = 0;
    let best = nearest.gap;
    let at = 0;
    for (let i: number = 1; i < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      const chord: number = hypotBinary64(x, y);
      const t = garmentSegmentShare(p.x - a.x, p.y - a.y, x, y);
      const gap: number = hypotBinary64(p.x - a.x - x * t, p.y - a.y - y * t);
      if (gap < best) {
        best = gap;
        at = length + chord * t;
      }
      length += chord;
    }
    if (best >= nearest.gap) continue;
    const share = at <= 2 * near ? 0 : length - at <= 2 * near ? 1 : at / length;
    nearest = {
      gap: best,
      run: edge.id,
      share,
      place: share === 0 ? edge.points[0]!
        : share === 1 ? edge.points[edge.points.length - 1]! : cutStation(edge.points, share * length),
    };
    if (best === 0) break;
  }
  return nearest;
}
