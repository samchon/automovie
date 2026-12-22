import type {
  AutoMovieSolidChartVector4,
  AutoMovieVector3Tuple,
  IAutoMovieSolidIntersection,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidTraceSolve } from "../../geometry/solid/AutoMovieGeometrySolidTraceSolve";

import { recordSolidTraceFailure } from "./recordSolidTraceFailure";
import { solidTraceSolveJacobian } from "./solidTraceSolveJacobian";

/*
 * The point's jets from the two surfaces' jets at a solution.
 * Returns: The point, or null when `J` is singular.
 */
export function solidTraceSolvePoint(
  a: IAutoMovieSolidSurface.IJet,
  b: IAutoMovieSolidSurface.IJet,
  law: IAutoMovieSolidTraceLaw.ILaw,
  t: number,
  x: Readonly<AutoMovieSolidChartVector4>,
  face: number,
  observation?: AutoMovieGeometrySolidTraceSolve.IObservation,
): IAutoMovieSolidIntersection.IPoint | null {
  if (observation?.meeting !== undefined && observation.meeting !== null)
    observation.meeting.jacobian = solidTraceSolveJacobian(a, b, law, t);

  const [gp, gphi] = law.grad(t);
  const au0: number = a.u[0];
  const au1: number = a.u[1];
  const au2: number = a.u[2];
  const av0: number = a.v[0];
  const av1: number = a.v[1];
  const av2: number = a.v[2];
  const bu0: number = b.u[0];
  const bu1: number = b.u[1];
  const bu2: number = b.u[2];
  const bv0: number = b.v[0];
  const bv1: number = b.v[1];
  const bv2: number = b.v[2];

  // Factor the 4x4 Jacobian once into call-local typed arrays, recording row
  // swaps and multipliers so both first-rate and second-rate solves match
  // `solveDenseSystem(solidTraceSolveJacobian(...), rhs)` bit for bit.
  const lu: Float64Array = new Float64Array(16);
  lu[0] = au0;
  lu[1] = av0;
  lu[2] = -bu0;
  lu[3] = -bv0;
  lu[4] = au1;
  lu[5] = av1;
  lu[6] = -bu1;
  lu[7] = -bv1;
  lu[8] = au2;
  lu[9] = av2;
  lu[10] = -bu2;
  lu[11] = -bv2;
  lu[12] = gp[0] * au0 + gp[1] * au1 + gp[2] * au2;
  lu[13] = gp[0] * av0 + gp[1] * av1 + gp[2] * av2 + gphi;
  lu[14] = 0;
  lu[15] = 0;

  let largest: number = 0;
  for (let i: number = 0; i < 16; ++i) {
    const mag: number = Math.abs(lu[i]!);
    if (mag > largest) largest = mag;
  }
  const threshold: number = 1e-14 * largest;
  const pivots: Int32Array = new Int32Array(4);

  for (let col: number = 0; col < 4; ++col) {
    let pivot: number = col;
    let pivotMag: number = Math.abs(lu[col * 4 + col]!);
    for (let row: number = col + 1; row < 4; ++row) {
      const mag: number = Math.abs(lu[row * 4 + col]!);
      if (mag > pivotMag) {
        pivot = row;
        pivotMag = mag;
      }
    }
    if (pivotMag <= threshold)
      return recordSolidTraceFailure(
        observation,
        "singular-first-rate",
        x,
        face,
      );
    pivots[col] = pivot;
    const colBase: number = col * 4;
    if (pivot !== col) {
      const pivBase: number = pivot * 4;
      for (let e: number = col; e < 4; ++e) {
        const tmp: number = lu[colBase + e]!;
        lu[colBase + e] = lu[pivBase + e]!;
        lu[pivBase + e] = tmp;
      }
    }
    const diag: number = lu[colBase + col]!;
    for (let row: number = col + 1; row < 4; ++row) {
      const rowBase: number = row * 4;
      const factor: number = lu[rowBase + col]! / diag;
      lu[rowBase + col] = factor;
      for (let e: number = col + 1; e < 4; ++e)
        lu[rowBase + e] = lu[rowBase + e]! - factor * lu[colBase + e]!;
    }
  }

  const rhs: Float64Array = new Float64Array(4);
  rhs[0] = 0;
  rhs[1] = 0;
  rhs[2] = 0;
  rhs[3] = -law.gt(a.p, t);
  for (let col: number = 0; col < 3; ++col) {
    const pivot: number = pivots[col]!;
    if (pivot !== col) {
      const tmp: number = rhs[col]!;
      rhs[col] = rhs[pivot]!;
      rhs[pivot] = tmp;
    }
    const val: number = rhs[col]!;
    for (let row: number = col + 1; row < 4; ++row)
      rhs[row] = rhs[row]! - lu[row * 4 + col]! * val;
  }
  const dt: number = rhs[3]! / lu[15]!;
  const dy: number = (rhs[2]! - lu[11]! * dt) / lu[10]!;
  const dp: number = (rhs[1]! - lu[6]! * dy - lu[7]! * dt) / lu[5]!;
  const ds: number =
    (rhs[0]! - lu[1]! * dp - lu[2]! * dy - lu[3]! * dt) / lu[0]!;
  const rate: AutoMovieSolidChartVector4 = [ds, dp, dy, dt];

  const ds2: number = ds * ds;
  const twoDsDp: number = 2 * ds * dp;
  const dp2: number = dp * dp;
  const qa0: number = 0 + ds2 * a.uu[0] + twoDsDp * a.uv[0] + dp2 * a.vv[0];
  const qa1: number = 0 + ds2 * a.uu[1] + twoDsDp * a.uv[1] + dp2 * a.vv[1];
  const qa2: number = 0 + ds2 * a.uu[2] + twoDsDp * a.uv[2] + dp2 * a.vv[2];

  const dy2: number = dy * dy;
  const twoDyDt: number = 2 * dy * dt;
  const dt2: number = dt * dt;
  const qb0: number = 0 + dy2 * b.uu[0] + twoDyDt * b.uv[0] + dt2 * b.vv[0];
  const qb1: number = 0 + dy2 * b.uu[1] + twoDyDt * b.uv[1] + dt2 * b.vv[1];
  const qb2: number = 0 + dy2 * b.uu[2] + twoDyDt * b.uv[2] + dt2 * b.vv[2];

  const tangent: AutoMovieVector3Tuple = [
    0 + ds * au0 + dp * av0,
    0 + ds * au1 + dp * av1,
    0 + ds * au2 + dp * av2,
  ];
  const qg: number =
    gp[0] * qa0 + gp[1] * qa1 + gp[2] * qa2 + law.extra(a.p, tangent, t);

  rhs[0] = -(qa0 - qb0);
  rhs[1] = -(qa1 - qb1);
  rhs[2] = -(qa2 - qb2);
  rhs[3] = -qg;
  for (let col: number = 0; col < 3; ++col) {
    const pivot: number = pivots[col]!;
    if (pivot !== col) {
      const tmp: number = rhs[col]!;
      rhs[col] = rhs[pivot]!;
      rhs[pivot] = tmp;
    }
    const val: number = rhs[col]!;
    for (let row: number = col + 1; row < 4; ++row)
      rhs[row] = rhs[row]! - lu[row * 4 + col]! * val;
  }
  const r23: number = rhs[3]! / lu[15]!;
  const r22: number = (rhs[2]! - lu[11]! * r23) / lu[10]!;
  const r21: number = (rhs[1]! - lu[6]! * r22 - lu[7]! * r23) / lu[5]!;
  const r20: number =
    (rhs[0]! - lu[1]! * r21 - lu[2]! * r22 - lu[3]! * r23) / lu[0]!;
  const rate2: AutoMovieSolidChartVector4 = [r20, r21, r22, r23];

  // The angle between the tangent planes from the normals' cross product.
  const na0: number = au1 * av2 - au2 * av1;
  const na1: number = au2 * av0 - au0 * av2;
  const na2: number = au0 * av1 - au1 * av0;
  const nb0: number = bu1 * bv2 - bu2 * bv1;
  const nb1: number = bu2 * bv0 - bu0 * bv2;
  const nb2: number = bu0 * bv1 - bu1 * bv0;
  const c0: number = na1 * nb2 - na2 * nb1;
  const c1: number = na2 * nb0 - na0 * nb2;
  const c2: number = na0 * nb1 - na1 * nb0;
  const sine: number =
    Math.hypot(c0, c1, c2) /
    (Math.hypot(na0, na1, na2) * Math.hypot(nb0, nb1, nb2));

  return {
    t,
    face,
    s: x[0],
    phi: x[1],
    y: x[2],
    theta: x[3],
    point: a.p,
    tangent,
    second: [
      0 + 1 * qa0 + r20 * au0 + r21 * av0,
      0 + 1 * qa1 + r20 * au1 + r21 * av1,
      0 + 1 * qa2 + r20 * au2 + r21 * av2,
    ],
    rate,
    rate2,
    angle: Math.asin(Math.min(1, sine)),
  };
}
