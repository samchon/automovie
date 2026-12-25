import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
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
  vertU?: Float64Array | null,
  vertV?: Float64Array | null,
  scratch?: {
    readonly P: AutoMovieVector2Tuple;
    readonly Q: AutoMovieVector2Tuple;
    readonly R: AutoMovieVector2Tuple;
    readonly S: AutoMovieVector2Tuple;
    readonly cp: AutoMovieVector2Tuple;
    readonly cq: AutoMovieVector2Tuple;
    readonly cr: AutoMovieVector2Tuple;
    readonly cs: AutoMovieVector2Tuple;
    readonly ids: [number, number, number, number];
    readonly charts: readonly [
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
    ];
    readonly triA: readonly [
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
    ];
    readonly triB: readonly [
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
      AutoMovieVector2Tuple,
    ];
  },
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
  let cp0: number;
  let cp1: number;
  let cq0: number;
  let cq1: number;
  let cr0: number;
  let cr1: number;
  let cs0: number;
  let cs1: number;
  if (vertU !== undefined && vertU !== null) {
    const vv: Float64Array = vertV!;
    cp0 = vertU[p]!;
    cp1 = vv[p]! + (lp - base) * phasePeriod;
    cq0 = vertU[q]!;
    cq1 = vv[q]! + (lq - base) * phasePeriod;
    cr0 = vertU[r]!;
    cr1 = vv[r]! + (lr - base) * phasePeriod;
    cs0 = vertU[s]!;
    cs1 = vv[s]! + (ls - base) * phasePeriod;
  } else {
    const vp: Readonly<AutoMovieVector2Tuple> = vertices.get(p)!;
    const vq: Readonly<AutoMovieVector2Tuple> = vertices.get(q)!;
    const vr: Readonly<AutoMovieVector2Tuple> = vertices.get(r)!;
    const vs: Readonly<AutoMovieVector2Tuple> = vertices.get(s)!;
    cp0 = vp[0];
    cp1 = vp[1] + (lp - base) * phasePeriod;
    cq0 = vq[0];
    cq1 = vq[1] + (lq - base) * phasePeriod;
    cr0 = vr[0];
    cr1 = vr[1] + (lr - base) * phasePeriod;
    cs0 = vs[0];
    cs1 = vs[1] + (ls - base) * phasePeriod;
  }

  // The quadrilateral read about its own centroid under the metric there: the uniform phase scale, or the local form's shear and scale.
  const cu: number = (cp0 + cq0 + cr0 + cs0) / 4;
  const cv: number = (cp1 + cq1 + cr1 + cs1) / 4;
  let shear: number = 0;
  let scale: number = uniform;
  if (local !== undefined) {
    let m: IAutoMovieSolidMeshPlan.IMetric;
    if (scratch !== undefined) {
      scratch.ids[0] = p;
      scratch.ids[1] = q;
      scratch.ids[2] = r;
      scratch.ids[3] = s;
      scratch.cp[0] = cp0;
      scratch.cp[1] = cp1;
      scratch.cq[0] = cq0;
      scratch.cq[1] = cq1;
      scratch.cr[0] = cr0;
      scratch.cr[1] = cr1;
      scratch.cs[0] = cs0;
      scratch.cs[1] = cs1;
      m = local(scratch.ids, scratch.charts);
    } else {
      m = local(
        [p, q, r, s],
        [
          [cp0, cp1],
          [cq0, cq1],
          [cr0, cr1],
          [cs0, cs1],
        ],
      );
    }
    shear = m.shear;
    scale = m.scale;
  }
  if (scale <= 0) return null;
  const P: AutoMovieVector2Tuple =
    scratch !== undefined ? scratch.P : [0, 0];
  const Q: AutoMovieVector2Tuple =
    scratch !== undefined ? scratch.Q : [0, 0];
  const R: AutoMovieVector2Tuple =
    scratch !== undefined ? scratch.R : [0, 0];
  const S: AutoMovieVector2Tuple =
    scratch !== undefined ? scratch.S : [0, 0];
  P[0] = cp0 - cu + shear * (cp1 - cv);
  P[1] = (cp1 - cv) * scale;
  Q[0] = cq0 - cu + shear * (cq1 - cv);
  Q[1] = (cq1 - cv) * scale;
  R[0] = cr0 - cu + shear * (cr1 - cv);
  R[1] = (cr1 - cv) * scale;
  S[0] = cs0 - cu + shear * (cs1 - cv);
  S[1] = (cs1 - cv) * scale;
  if (incircleSolidChart(P, Q, R, S) <= 0) return null;
  if (scratch !== undefined) {
    scratch.cp[0] = cp0;
    scratch.cp[1] = cp1;
    scratch.cq[0] = cq0;
    scratch.cq[1] = cq1;
    scratch.cr[0] = cr0;
    scratch.cr[1] = cr1;
    scratch.cs[0] = cs0;
    scratch.cs[1] = cs1;
    if (
      !representedSolidChartTriangle(scratch.triA, period, indexed) ||
      !representedSolidChartTriangle(scratch.triB, period, indexed)
    )
      return null;
  } else {
    const cp: AutoMovieVector2Tuple = [cp0, cp1];
    const cq: AutoMovieVector2Tuple = [cq0, cq1];
    const cr: AutoMovieVector2Tuple = [cr0, cr1];
    const cs: AutoMovieVector2Tuple = [cs0, cs1];
    if (
      !representedSolidChartTriangle([cp, cs, cr], period, indexed) ||
      !representedSolidChartTriangle([cs, cq, cr], period, indexed)
    )
      return null;
  }
  return {
    first: { vertices: [p, s, r], lifts: [0, ls - lp, lr - lp] },
    second: { vertices: [s, q, r], lifts: [0, lq - ls, lr - ls] },
  };
}
