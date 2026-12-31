import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanJoinSite } from "../face/humanJoinSite";
import { intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";
import { mixPoint } from "./mixPoint";

/**
 * Follow the plate from its exposed centre to the first crossing on
 * either bank. A normal offset of a curved nail changes both the axial
 * and the angular address on the digit. Only the shared crossing belongs
 * to the skin. Other samples retain their address on the plate.
 */
export function traceHumanNailBanks(skin: IHumanSkinSketch, mirror: boolean) {
  const cross = intersectHumanSkinStrip(skin, "entry");
  return (points: readonly AutoMovieVector3Tuple[], centre: number, low: number, high: number) => {
    const bank = (step: number) => {
      // The last point closes the body below the centre. Stop at the
      // anchors on either side, before that deep closing edge.
      for (let j = centre; j + step >= 0 && j + step < points.length - 1; j += step) {
        const hit = cross(points[j]!, points[j + step]!);
        if (hit) return {
          column: j + step * hit.along,
          site: humanJoinSite(skin, hit.point, hit.station, hit.share, mirror),
        };
      }
      return undefined;
    };
    const first = bank(-1);
    const last = bank(1);
    if (!first || !last || first.column >= centre || last.column <= centre) return undefined;
    // Plate columns run opposite to skin bearings. Neither bank may
    // overtake the neighbouring pulp column.
    const a = first.site.share * 360;
    const b = last.site.share * 360;
    if (b <= low || a <= b || high <= a) return undefined;
    const end = points.length - 3;
    const left = Math.min(centre, Math.max(2, Math.floor(first.column) + 1));
    const right = Math.max(centre, Math.min(end - 1, Math.ceil(last.column) - 1));
    return (j: number, row: number) => {
      if (j === 1) return { digit: true, site: first.site };
      if (j === end) return { digit: true, site: last.site };
      // Keep every interior column that still fits. Redistribute only
      // the samples between a cut and its nearest retained support.
      const column = j < left ? first.column + (left - first.column) * (j - 1) / (left - 1)
        : j > right ? last.column + (right - last.column) * (end - j) / (end - right) : j;
      const i = Math.floor(column);
      const point = i === column ? points[i]! : mixPoint(points[i]!, points[i + 1]!, column - i);
      return {
        digit: false,
        site: { point: mirror ? [-point[0], point[1], point[2]] as AutoMovieVector3Tuple : point,
          station: row, share: column / points.length },
      };
    };
  };
}
