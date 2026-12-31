import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDriftMap } from "./ISurfaceDriftMap";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceForm } from "./ISurfaceForm";
import { SURFACE_DRIFT_MOTION } from "./SURFACE_DRIFT_MOTION";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { coversSurface } from "./coversSurface";
import { cutSurfaceFeatures } from "./cutSurfaceFeatures";
import { measureSurfaceFeature } from "./measureSurfaceFeature";
import { spanSurfaceTouch } from "./spanSurfaceTouch";

/**
 * Tell how the middle of the area that two surfaces share follows a motion that keeps it.
 *
 * The borders that belong to B move with it over A at the speed `w = v + ω × x`, and all others rest. So the
 * middle moves by `∮ x (w · g) ds / area` over the borders of B with their outward normal `g` in the plane, where `x` starts
 * at the middle. Borders between two parts of one surface cancel out.
 *
 * @param close Metres within which two borders lie on each other.
 * @returns The rates, `null` where no area is shared, and `ridge` where outer borders of both lie on each other. Then
 *   the area shrinks one way and keeps its size the other way. `normal` where rounding leaves the rates open.
 */
export function driftSharedArea(
  a: readonly ISurfaceFeature[],
  b: readonly ISurfaceFeature[],
  close: number,
): ISurfaceDriftMap | "ridge" | "normal" | null {
  const cuts: ICut[] = [];
  let area: number = 0, mu: number = 0, mv: number = 0, around: number = 0;
  let tilt: number = Infinity;
  for (const one of a)
    for (const two of b) {
      if (one.points.length < 6 || two.points.length < 6 || apart(one, two)) continue;
      const { points, owners } = cutSurfaceFeatures(one.points, two.points);
      if (points.length < 6) continue;
      const measure = measureSurfaceFeature(points);
      // What rounding leaves of a common border is no area.
      if (measure.area <= close * measure.across) continue;
      cuts.push({ points, owners, one, two });
      area += measure.area;
      mu += measure.area * measure.u;
      mv += measure.area * measure.v;
      around += measure.around;
      tilt = Math.min(tilt, one.tilt + two.tilt);
    }
  if (cuts.length === 0) return null;
  const u: number = mu / area, v: number = mv / area;

  const sums: [[number, number, number], [number, number, number]] = [[0, 0, 0], [0, 0, 0]];
  // Whether borders of either surface bound a part that belongs to a disc.
  let ownA: boolean = false, ownB: boolean = false;
  for (const { points, owners, one, two } of cuts)
    for (let i: number = 0; i < points.length; i += 2) {
      const j: number = i + 2 < points.length ? i + 2 : 0;
      const pu: number = points[i]!, pv: number = points[i + 1]!;
      const qu: number = points[j]!, qv: number = points[j + 1]!;
      const du: number = qu - pu, dv: number = qv - pv;
      const long: number = hypotBinary64(du, dv);
      if (long <= 4 * close) continue;
      let owner: number = owners[i / 2]!;
      // A border that its own surface goes on behind is none.
      const goesOn = (features: readonly ISurfaceFeature[]): boolean => {
        const su: number = 4 * close * dv / long, sv: number = -4 * close * du / long;
        return coversSurface(
          features,
          pu + du / 8 + su, pv + dv / 8 + sv,
          qu - du / 8 + su, qv - dv / 8 + sv,
          close,
        );
      };
      if (alongside(owner === 0 ? two.points : one.points, pu, pv, qu, qv)) {
        if (goesOn(a)) owner = goesOn(b) ? 0 : 1;
        else if (goesOn(b)) owner = 0;
        else return "ridge";
      }
      if ((one.round || two.round) && !goesOn(owner === 0 ? a : b)) {
        if (owner === 0) ownA = true;
        else ownB = true;
      }
      if (owner === 0) continue;
      // Outward normal times the length. The turn makes the integrand a square of the way, which Simpson's rule sums exactly.
      const gu: number = dv, gv: number = -du;
      const ends: readonly (readonly [number, number, number])[] = [
        [pu - u, pv - v, 1],
        [(pu + qu) / 2 - u, (pv + qv) / 2 - v, 4],
        [qu - u, qv - v, 1],
      ];
      for (const [x, y, weight] of ends) {
        const spin: number = x * gv - y * gu;
        for (const [k, way] of [[0, x], [1, y]] as const) {
          sums[k][0] += weight / 6 * way * gu;
          sums[k][1] += weight / 6 * way * gv;
          sums[k][2] += weight / 6 * way * spin;
        }
      }
    }
  const row = ([alongU, alongV, spin]: readonly [number, number, number]): SurfaceDriftRow =>
    [alongU / area, alongV / area, 0, 0, spin / area];
  const extents = spanSurfaceTouch(cuts.flatMap(({ points }) => points), u, v, close);
  const doubt: number = tilt + 32 * Number.EPSILON;
  // A disc that lies wholly in the other face moves as one with its surface, however its rim is drawn.
  const error: number = 16 * (doubt + close * around / area) + (ownA && ownB ? RIM : 0);
  if (error > 1 / 4) return "normal";
  return {
    forms: [FLAT, FLAT],
    place: [row(sums[0]), row(sums[1])],
    turn: SURFACE_DRIFT_MOTION.still,
    middle: [u, v],
    extents,
    crossed: false,
    doubt,
    error,
    size: extents.length === 0 ? 0 : hypotBinary64(extents[0]![0], extents[0]![1]),
  };

  /** Whether some border of a polygon runs along a side. */
  function alongside(points: Float64Array, pu: number, pv: number, qu: number, qv: number): boolean {
    for (let i: number = 0; i < points.length; i += 2) {
      const j: number = i + 2 < points.length ? i + 2 : 0;
      const au: number = points[i]!, av: number = points[i + 1]!;
      const du: number = points[j]! - au, dv: number = points[j + 1]! - av;
      const within: number = close * hypotBinary64(du, dv);
      if (
        within > 0 &&
        Math.abs(du * (pv - av) - dv * (pu - au)) <= within &&
        Math.abs(du * (qv - av) - dv * (qu - au)) <= within
      )
        return true;
    }
    return false;
  }
}

/**
 * Share of a speed by which the borders of a disc may differ from those of the polygon that stands for it.
 * Its 64 sides turn from the rim by at most `π / 64`.
 */
const RIM: number = 0.05;

const FLAT: ISurfaceForm = {
  type: "flat",
  direction: [0, 0],
  offset: [0, 0],
  bend: { uu: 0, uv: 0, vv: 0 },
  lean: 1,
  sway: 0,
  tilt: 0,
};

/** What two faces share, with whose each of its sides is. */
interface ICut {
  readonly points: number[];
  readonly owners: number[];
  readonly one: ISurfaceFeature;
  readonly two: ISurfaceFeature;
}

function apart({ box: one }: ISurfaceFeature, { box: two }: ISurfaceFeature): boolean {
  return one[0] > two[2] || two[0] > one[2] || one[1] > two[3] || two[1] > one[3];
}
