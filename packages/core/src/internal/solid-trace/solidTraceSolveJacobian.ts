import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
  IAutoMovieSolidTraceLaw,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/AutoMovieCoreSolidVector";

/*
 * The 4 by 4 Jacobian by rows: the meeting's three, then the parameter's.
 */
export function solidTraceSolveJacobian(
  a: IAutoMovieSolidSurface.IJet,
  b: IAutoMovieSolidSurface.IJet,
  law: IAutoMovieSolidTraceLaw.ILaw,
  t: number,
): number[][] {
  const [gp, gphi]: [AutoMovieVector3Tuple, number] = law.grad(t);
  return [
    ...[0, 1, 2].map((i: number): number[] => [
      a.u[i]!,
      a.v[i]!,
      -b.u[i]!,
      -b.v[i]!,
    ]),
    [AutoMovieCoreSolidVector.dot(gp, a.u), AutoMovieCoreSolidVector.dot(gp, a.v) + gphi, 0, 0],
  ];
}
