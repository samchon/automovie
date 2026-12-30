import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanNostrilSketch } from "./alignHumanNostril";
import {
  type IHumanJoinSite,
  humanJoinSite,
  humanSkinGenerator,
  intersectHumanSkinStrip,
} from "./intersectHumanSkinStrip";

type Part = "noseWing" | "noseRim" | "columella" | "noseTip";
type Margin = IHumanJoinSite & { readonly part: Part };

/**
 * Approach the ala along each generator of the cutter, from air into
 * the first exposed positive operand. The opening can be tilted or
 * edited separately on either side. The external crease and the lining
 * share a crossing but occupy opposite sides of the rounded transition.
 */
export function traceHumanAlarJoin(
  nostril: IHumanNostrilSketch, noseRim: IHumanSkinSketch, noseWing: IHumanSkinSketch,
  columella: IHumanSkinSketch, right: boolean, count: number, noseTip?: IHumanSkinSketch,
  nostrilCut: number = HUMAN_SKIN_JOINS.nostrilCut.share * (nostril.half ?? noseWing.half ?? 0),
): {
  readonly rays: Float64Array;
  readonly margin: Margin[];
  readonly lining: IHumanJoinSite[][];
  readonly notes: IAutoMovieConstructionDiagnostic[];
} {
  const parts: [Part, IHumanSkinSketch][] = [
    ["noseRim", noseRim], ["noseWing", noseWing], ["columella", columella],
  ];
  if (noseTip) parts.push(["noseTip", noseTip]);
  const skin = parts.map(([part, sketch]) => ({
    part, cross: intersectHumanSkinStrip(sketch),
    central: part === "columella" || part === "noseTip",
  }));
  const sources = { noseWing, noseRim, columella, noseTip };
  const row = nostril.rows[1]!;
  const n = row.length;
  const last = nostril.rows.length - 1;
  const { basalColumns } = nostril;
  const front = basalColumns ? humanSkinGenerator(nostril, basalColumns[0]!)(1) : row[0]!;
  const rear = basalColumns
    ? humanSkinGenerator(nostril, basalColumns[(basalColumns.length - 1) / 2]!)(1)
    : row[Math.floor(n / 2)]!;
  // The hole loop climbs the lateral wall, turns about the lobule,
  // then returns along the columella. The authored drop runs backwards
  // relative to that loop. Rotate by whole intervals to retain its axes.
  const angle = M.atan2(rear[0] - front[0], front[2] - rear[2]);
  const phase = Math.round(count * (1 / 3 + angle / (2 * Math.PI)));
  const rays = new Float64Array(count);
  const margin: Margin[] = [];
  const lining = Array.from({ length: last }, (): IHumanJoinSite[] => []);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const crease = humanSkinGenerator(noseRim, noseRim.rows[0]!.length / 4);
  const opposite = noseRim.rows[0]![3 * noseRim.rows[0]!.length / 4]!;
  const out = V.sub(crease(0), opposite);
  const forward = (p: AutoMovieVector3Tuple) => p[1] * out[2] - p[2] * out[1];
  const levels = noseRim.rows.map((_, i) => forward(crease(i)));
  for (let k = 0; k < count; ++k) {
    const index = (phase + 2 * count - k) % count;
    let ray = index * n / count;
    if (basalColumns) {
      const at = index * (basalColumns.length - 1) / count;
      const i = Math.floor(at);
      const first = basalColumns[i]!;
      ray = (first + (at - i) * (basalColumns[i + 1]! - first)) % n;
    }
    rays[k] = ray;
    const read = humanSkinGenerator(nostril, ray);
    let from = nostril.start!;
    let at = Infinity;
    let owner: Part = "noseWing";
    let hit: IHumanJoinSite | undefined;
    for (let r = 0; r <= last && !hit; ++r) {
      const to = read(r);
      // Both wings are sketched in left coordinates. The septum and
      // lobule span both sides, with no symmetry required of either.
      const start = right ? reflectHumanPoint(from) : from;
      const end = right ? reflectHumanPoint(to) : to;
      for (const { part, cross, central } of skin) {
        const candidate = central ? cross(start, end) : cross(from, to);
        if (!candidate || r - 1 + candidate.along >= at) continue;
        owner = part;
        at = r - 1 + candidate.along;
        hit = candidate;
      }
      from = to;
    }
    if (!hit || at >= last) {
      notes.push({
        node: right ? "nostril.right" : "nostril",
        contract: "the vestibule enters the wing, column or lobule",
        detail: `No exposed nasal tissue before the dome at ray ${ray}.`,
      });
      at = 1;
      owner = "noseWing";
      hit = { point: read(at), station: at, share: ray / n };
    }
    // The free lateral blade follows the roll at this same longitudinal
    // section. Never continue it behind the sill or inside the lining.
    if (k < count / 3 && (owner === "noseWing" || owner === "noseRim")) {
      const level = forward(hit.point);
      const hi = levels.findIndex((value) => value >= level);
      if (hi > 0) {
        const low = levels[hi - 1]!;
        const station = hi - 1 + (level - low) / (levels[hi]! - low);
        const point = crease(station);
        if (point[0] > hit.point[0]) {
          owner = "noseRim";
          hit = { point, station, share: 0.25 };
        }
      }
    }
    const reflect = right && (owner === "noseWing" || owner === "noseRim");
    margin.push({ part: owner, ...humanJoinSite(sources[owner]!, hit.point, hit.station, hit.share, reflect) });
    // Walk half a blend width down the lining even when the cut falls
    // just before a station. Keep the deeper courses fixed and let
    // the transition move continuously across the station boundary.
    let first = at;
    let remaining = 0.5 * nostrilCut;
    let point = read(at);
    for (let r = Math.floor(at) + 1; remaining > 0 && r <= last; ++r) {
      const next = read(r);
      const length = V.distance(point, next);
      if (remaining < length) {
        first += (r - first) * remaining / length;
        break;
      }
      remaining -= length;
      point = next;
      first = r;
    }
    const limit = (at + last) / 2;
    if (first > limit) {
      // Preserve space for the rest of the lining. Report the physical
      // shortfall on the retained generator even if the requested walk
      // ran past the final ring, where the blind end begins.
      let length = 0;
      let previous = read(at);
      for (let r = Math.floor(at) + 1; r <= Math.ceil(limit); ++r) {
        const next = read(Math.min(r, limit));
        length += V.distance(previous, next);
        previous = next;
      }
      notes.push({
        node: right ? "nostril.right" : "nostril",
        contract: "the exposed rim has half a cut width of lining before the retained passage",
        detail: `At ray ${ray} the lining has ${length} mm for a ${0.5 * nostrilCut} mm transition.`,
      });
      first = limit;
    }
    const fixed = Math.min(last, Math.max(2, first + 1));
    for (let r = 1; r <= last; ++r) {
      const u = r < fixed ? first + (fixed - first) * (r - 1) / (fixed - 1) : r;
      lining[r - 1]!.push(humanJoinSite(nostril, read(u), u, ray / n, right));
    }
  }
  return { rays, margin, lining, notes };
}
