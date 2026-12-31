import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanNostrilSketch } from "./IHumanNostrilSketch";
import type { IHumanJoinSite } from "./IHumanJoinSite";
import { humanJoinSite } from "./humanJoinSite";
import { humanSkinGenerator } from "./humanSkinGenerator";
import { intersectHumanSkinStrip } from "./intersectHumanSkinStrip";

type Part = "noseWing" | "noseRim" | "columella" | "noseTip" | "nose";
type Margin = IHumanJoinSite & { readonly part: Part | "nostril" | "nostril.right" };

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
  nose?: IHumanSkinSketch,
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
  if (nose) parts.push(["nose", nose]);
  const skin = parts.map(([part, sketch]) => ({
    part, cross: intersectHumanSkinStrip(sketch, "entry"),
    central: part === "columella" || part === "noseTip" || part === "nose",
  }));
  const sources = { noseWing, noseRim, columella, noseTip, nose };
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
  const crease = humanSkinGenerator(noseRim, noseRim.rows[0]!.length / 4);
  const opposite = noseRim.rows[0]![3 * noseRim.rows[0]!.length / 4]!;
  const out = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(crease(0), opposite))!;
  const forward = (p: AutoMovieVector3Tuple) => p[1] * out[2] - p[2] * out[1];
  // Use the basal plane of the fitted alar roll. The world depth
  // of the two ends also contains the rise of the opening.
  const angle = AutoMovieGeometryMath.atan2(rear[0] - front[0], forward(AutoMovieGeometrySolidVector.sub(front, rear)));
  const phase = Math.round(count * (1 / 3 + angle / (2 * Math.PI)));
  const rays = new Float64Array(count);
  const margin: Margin[] = [];
  const lining = Array.from({ length: last }, (): IHumanJoinSite[] => []);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const lengths = new Float64Array(last + 1);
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
      // Both wings are sketched in left coordinates. The septum,
      // lobule and dorsum span both sides in the bind frame.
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
        contract: "the vestibule enters the wing, column, lobule or dorsum",
        detail: `No exposed nasal tissue before the dome at ray ${ray}.`,
      });
      at = 1;
      // Keep the measured aperture on its own cutter. A row of
      // the wing runs across a different plane and has no such ray.
      margin.push({
        part: right ? "nostril.right" : "nostril",
        ...humanJoinSite(nostril, read(at), at, ray / n, right),
      });
    } else {
      // The free lateral blade follows the roll at the same longitudinal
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
    }
    // Reserve as much lining again beyond the half-width transition.
    // An edited passage can concentrate most of its stations near
    // the sill, so divide the available length in millimetres.
    let point = read(at);
    let length = 0;
    const nextRow = Math.floor(at) + 1;
    for (let r = nextRow; r <= last && length < nostrilCut; ++r) {
      const next = read(r);
      length += AutoMovieGeometrySolidVector.distance(point, next);
      lengths[r] = length;
      point = next;
    }
    if (length < nostrilCut)
      notes.push({
        node: right ? "nostril.right" : "nostril",
        contract: "the exposed rim has half a cut width of lining before the retained passage",
        detail: `At ray ${ray} the lining has ${length / 2} mm for a ${nostrilCut / 2} mm transition.`,
      });
    const target = Math.min(length, nostrilCut) / 2;
    let first = at;
    let prior = 0;
    for (let r = nextRow; r <= last && prior < target; ++r) {
      const end = lengths[r]!;
      if (end >= target) {
        first += (r - first) * (target - prior) / (end - prior);
        break;
      }
      prior = end;
      first = r;
    }
    const fixed = Math.min(last, Math.max(2, first + 1));
    for (let r = 1; r <= last; ++r) {
      const u = r < fixed ? first + (fixed - first) * (r - 1) / (fixed - 1) : r;
      lining[r - 1]!.push(humanJoinSite(nostril, read(u), u, ray / n, right));
    }
  }
  return { rays, margin, lining, notes };
}
