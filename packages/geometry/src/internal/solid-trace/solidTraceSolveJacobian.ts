import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieSolidTraceLaw } from "../../geometry/solid/IAutoMovieSolidTraceLaw";

/*
 * The 4 by 4 Jacobian by rows: the meeting's three, then the parameter's.
 */
export function solidTraceSolveJacobian(
  a: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
  b: Pick<IAutoMovieSolidSurface.IJet, "u" | "v">,
  law: IAutoMovieSolidTraceLaw.ILaw,
  t: number,
): number[][] {
  const [gp, gphi]: [AutoMovieVector3Tuple, number] = law.grad(t);
  return [
    [a.u[0], a.v[0], -b.u[0], -b.v[0]],
    [a.u[1], a.v[1], -b.u[1], -b.v[1]],
    [a.u[2], a.v[2], -b.u[2], -b.v[2]],
    [
      AutoMovieGeometrySolidVector.dot(gp, a.u),
      AutoMovieGeometrySolidVector.dot(gp, a.v) + gphi,
      0,
      0,
    ],
  ];
}
