import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";


export function solidTraceSolveShifted(
  p: IAutoMovieSolidIntersection.IPoint,
  theta: number,
  phi: number,
  t: number,
): IAutoMovieSolidIntersection.IPoint {
  return theta === 0 && phi === 0 && t === 0
    ? p
    : { ...p, theta: p.theta + theta, phi: p.phi + phi, t: p.t + t };
}
