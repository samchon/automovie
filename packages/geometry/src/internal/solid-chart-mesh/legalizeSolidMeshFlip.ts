import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import type { ILegalizeSolidMeshFlip } from "./ILegalizeSolidMeshFlip";
import type { ILegalizeSolidMeshSide } from "./ILegalizeSolidMeshSide";
import { incircleSolidChart } from "./incircleSolidChart";
import { representedSolidChartTriangle } from "./representedSolidChartTriangle";

/*
 * The flipped pair across a shared side, or null when the side is locally
 * Delaunay or a new triangle breaks the planner's representability rules. The
 * first returned triangle is `(P, S, R)` and the second `(S, Q, R)`, so the new
 * diagonal is the first triangle's side from corner 1 to corner 2.
 */
export function legalizeSolidMeshFlip(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  one: ILegalizeSolidMeshSide,
  two: ILegalizeSolidMeshSide,
  period: number | undefined,
  indexed: boolean,
  uniform: number,
  local: IAutoMovieSolidMeshPlan.LocalMetric | undefined,
): ILegalizeSolidMeshFlip | null {
  const t1: IAutoMovieSolidMeshPlan.ITriangle = triangles[one.triangle]!;
  const t2: IAutoMovieSolidMeshPlan.ITriangle = triangles[two.triangle]!;
  const c10: number = one.corner;
  const c11: number = c10 === 2 ? 0 : c10 + 1;
  const c12: number = c11 === 2 ? 0 : c11 + 1;
  const c20: number = two.corner;
  const c21: number = c20 === 2 ? 0 : c20 + 1;
  const c22: number = c21 === 2 ? 0 : c21 + 1;
  const p: number = t1.vertices[c10]!;
  const q: number = t1.vertices[c11]!;
  const r: number = t1.vertices[c12]!;
  const q2: number = t2.vertices[c20]!;
  const p2: number = t2.vertices[c21]!;
  const s: number = t2.vertices[c22]!;
  // The second triangle must run the shared side backwards in the same cover.
  if (q2 !== q || p2 !== p) return null;
  const lp: number = t1.lifts[c10]!;
  const lq: number = t1.lifts[c11]!;
  const lr: number = t1.lifts[c12]!;
  const lq2: number = t2.lifts[c20]!;
  const lp2: number = t2.lifts[c21]!;
  const ls2: number = t2.lifts[c22]!;
  const offset: number = lp - lp2;
  if (lq2 + offset !== lq) return null;
  const ls: number = ls2 + offset;
  if (p === q || p === r || p === s || q === r || q === s || r === s)
    return null;

  // One canonical cover: the least ID's occurrence at lift zero.
  let minId: number = p;
  let base: number = lp;
  if (q < minId) {
    minId = q;
    base = lq;
  }
  if (r < minId) {
    minId = r;
    base = lr;
  }
  if (s < minId) base = ls;

  const phasePeriod: number = period ?? 0;
  const vp: Readonly<AutoMovieVector2Tuple> = vertices.get(p)!;
  const vq: Readonly<AutoMovieVector2Tuple> = vertices.get(q)!;
  const vr: Readonly<AutoMovieVector2Tuple> = vertices.get(r)!;
  const vs: Readonly<AutoMovieVector2Tuple> = vertices.get(s)!;
  const cp0: number = vp[0];
  const cp1: number = vp[1] + (lp - base) * phasePeriod;
  const cq0: number = vq[0];
  const cq1: number = vq[1] + (lq - base) * phasePeriod;
  const cr0: number = vr[0];
  const cr1: number = vr[1] + (lr - base) * phasePeriod;
  const cs0: number = vs[0];
  const cs1: number = vs[1] + (ls - base) * phasePeriod;

  // The quadrilateral read about its own centroid under the metric there: the uniform phase scale, or the local form's shear and scale.
  const cu: number = (cp0 + cq0 + cr0 + cs0) / 4;
  const cv: number = (cp1 + cq1 + cr1 + cs1) / 4;
  let shear: number = 0;
  let scale: number = uniform;
  if (local !== undefined) {
    const m: IAutoMovieSolidMeshPlan.IMetric = local(
      [p, q, r, s],
      [
        [cp0, cp1],
        [cq0, cq1],
        [cr0, cr1],
        [cs0, cs1],
      ],
    );
    shear = m.shear;
    scale = m.scale;
  }
  if (scale <= 0) return null;
  const P: AutoMovieVector2Tuple = [
    cp0 - cu + shear * (cp1 - cv),
    (cp1 - cv) * scale,
  ];
  const Q: AutoMovieVector2Tuple = [
    cq0 - cu + shear * (cq1 - cv),
    (cq1 - cv) * scale,
  ];
  const R: AutoMovieVector2Tuple = [
    cr0 - cu + shear * (cr1 - cv),
    (cr1 - cv) * scale,
  ];
  const S: AutoMovieVector2Tuple = [
    cs0 - cu + shear * (cs1 - cv),
    (cs1 - cv) * scale,
  ];
  if (incircleSolidChart(P, Q, R, S) <= 0) return null;
  const cp: AutoMovieVector2Tuple = [cp0, cp1];
  const cq: AutoMovieVector2Tuple = [cq0, cq1];
  const cr: AutoMovieVector2Tuple = [cr0, cr1];
  const cs: AutoMovieVector2Tuple = [cs0, cs1];
  if (
    !representedSolidChartTriangle([cp, cs, cr], period, indexed) ||
    !representedSolidChartTriangle([cs, cq, cr], period, indexed)
  )
    return null;
  return {
    first: { vertices: [p, s, r], lifts: [0, ls - lp, lr - lp] },
    second: { vertices: [s, q, r], lifts: [0, lq - ls, lr - ls] },
  };
}
