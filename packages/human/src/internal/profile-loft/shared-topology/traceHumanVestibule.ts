import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanJoinSite, humanSkinGenerator, intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";

/**
 * Trace the oral lining from the pharynx towards the opening.
 *
 * A generator first enters the slit at a different depth on the roof,
 * floor and cheek. Only its anterior continuation belongs to both voids.
 * Keep the slit and sac addresses separate at that crossing.
 */
export function traceHumanVestibule(
  sac: IHumanSkinSketch,
  slit: IHumanSkinSketch,
  lining: ReturnType<typeof intersectHumanSkinStrip>,
  tips: readonly AutoMovieVector3Tuple[],
  notes: IAutoMovieConstructionDiagnostic[],
  accuracyMm: number = 1000 * HUMAN_SKIN_ACCURACY,
) {
  const cross = intersectHumanSkinStrip(slit);
  const count: number = tips.length;
  const last: number = sac.rows.length - 1;
  const end: number = sac.end ? last + 1 : last;
  const mid = slit.rows[(slit.rows.length - 1) / 2]!;
  const opening = sac.end && lining(mid[0]!, mid[mid.length / 2]!);
  // The slit may pass above or below the pole. Unroll the cap into
  // concentric rings and aim at the slit axis on the anterior wall.
  // Outside the enclosing ring the original generators stay intact.
  const radius = opening ? end - opening.station : 0;
  const start = opening ? Math.max(0, Math.floor(opening.station) - 1) : end;
  const tau = 2 * Math.PI;
  const x = opening ? radius * M.sin(tau * opening.share) : 0;
  const y = opening ? radius * M.cos(tau * opening.share) : 0;
  const unresolved: number[] = [];
  const courses = tips.map((tip, k) => {
    // The slit starts at the left commissure. A sac ring starts on
    // the median roof and passes around the left wall to the floor.
    const phase: number = ((count / 4 + count - k) % count) / count;
    const columns = sac.rows[0]!.length;
    const meridian = humanSkinGenerator(sac, phase * columns);
    const at = (s: number) => {
      if (!opening || s <= start) return humanJoinSite(sac, meridian(s), s, phase, false);
      if (s === end) return humanJoinSite(sac, opening.point, opening.station, opening.share, false);
      const weight = (s - start) / (end - start);
      const u = (end - s) * M.sin(phase * tau) + weight * x;
      const v = (end - s) * M.cos(phase * tau) + weight * y;
      const row = Math.min(end, Math.max(start, end - Math.sqrt(u * u + v * v)));
      const share = (1 + M.atan2(u, v) / tau) % 1;
      return humanJoinSite(sac, humanSkinGenerator(sac, share * columns)(row), row, share, false);
    };
    let before: AutoMovieVector3Tuple = at(0).point;
    for (let r: number = 1; r <= end; ++r) {
      let after: AutoMovieVector3Tuple = at(r).point;
      let hit = cross(before, after);
      if (hit) {
        let low = r - 1;
        let high = r;
        // Only the re-centred courses bend across the original rulings.
        // Bound the chord error there in the physical section.
        while (r > start && V.distance(before, after) > accuracyMm) {
          const half = (low + high) / 2;
          if (half === low || half === high) break;
          const p = at(half).point;
          const first = cross(before, p);
          if (first) {
            hit = first;
            high = half;
            after = p;
          } else {
            const second = cross(p, after);
            if (!second) break;
            hit = second;
            low = half;
            before = p;
          }
        }
        const row = low + hit.along * (high - low);
        if (row > 0 && row < end) {
          const seed = hit.point;
          if (V.distance(seed, at(row).point) <= accuracyMm) return { row, at, seed };
        }
        break;
      }
      before = after;
    }
    unresolved.push(k);
    // A disconnected void has no shared section. Keep a drawable
    // guide behind this wall alone and report the absent intersection.
    let row: number = last;
    while (row > 1 && at(row).point[2] >= tip[2]) --row;
    return { row, at, seed: undefined };
  });
  if (unresolved.length) notes.push({
    node: "mouth.sac", contract: "the oral lining crosses the slit before its anterior pole",
    detail: `No common section on oral meridians ${unresolved.join(", ")}. Retained the individual wall guides.`,
  });
  return courses;
}
