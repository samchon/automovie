import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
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
  const J: number[][] = solidTraceSolveJacobian(a, b, law, t);
  if (observation?.meeting !== undefined && observation.meeting !== null)
    observation.meeting.jacobian = J;
  const rate: number[] | null = AutoMovieGeometryMath.solveLinearSystem(J, [
    0,
    0,
    0,
    -law.gt(a.p, t),
  ]);
  if (rate === null)
    return recordSolidTraceFailure(observation, "singular-first-rate", x, face);
  const [ds, dp, dy, dt] = rate as AutoMovieSolidChartVector4;
  const qa: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [ds * ds, a.uu],
    [2 * ds * dp, a.uv],
    [dp * dp, a.vv],
  ]);
  const qb: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [dy * dy, b.uu],
    [2 * dy * dt, b.uv],
    [dt * dt, b.vv],
  ]);
  const tangent: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [ds, a.u],
    [dp, a.v],
  ]);
  const qg: number = AutoMovieGeometrySolidVector.dot(law.grad(t)[0], qa) +
    law.extra(a.p, tangent, t);
  const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(qa, qb);
  const rate2: number[] | null = AutoMovieGeometryMath.solveLinearSystem(J, [
    -q[0],
    -q[1],
    -q[2],
    -qg,
  ]);
  if (rate2 === null)
    return recordSolidTraceFailure(observation, "singular-second-rate", x, face);

  // The angle between the tangent planes from the normals' cross product.
  const na: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(a.u, a.v);
  const nb: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(b.u, b.v);
  const sine: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(na, nb)) /
    (AutoMovieGeometrySolidVector.norm(na) *
    AutoMovieGeometrySolidVector.norm(nb));

  return {
    t,
    face,
    s: x[0],
    phi: x[1],
    y: x[2],
    theta: x[3],
    point: a.p,
    tangent,
    second: AutoMovieGeometrySolidVector.combine([
      [1, qa],
      [rate2[0]!, a.u],
      [rate2[1]!, a.v],
    ]),
    rate: rate as AutoMovieSolidChartVector4,
    rate2: rate2 as AutoMovieSolidChartVector4,
    angle: Math.asin(Math.min(1, sine)),
  };
}
