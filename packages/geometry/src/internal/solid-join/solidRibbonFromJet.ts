import type { IAutoMovieBlendCrossJet } from "../../geometry/solid/IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** Project a previously admitted surface jet onto the chosen rail direction. */
export function solidRibbonFromJet(
  j: IAutoMovieSolidSurface.IJet,
  du: number,
  dv: number,
  a: number,
): IAutoMovieBlendCrossJet {
  const u: number = a * du;
  const v: number = a * dv;
  const uu: number = a * a * du * du;
  const uv: number = 2 * a * a * du * dv;
  const vv: number = a * a * dv * dv;
  // Preserve the positive-zero accumulator and addition order of combine.
  return {
    point: j.p,
    first: [
      0 + u * j.u[0] + v * j.v[0],
      0 + u * j.u[1] + v * j.v[1],
      0 + u * j.u[2] + v * j.v[2],
    ],
    second: [
      0 + uu * j.uu[0] + uv * j.uv[0] + vv * j.vv[0],
      0 + uu * j.uu[1] + uv * j.uv[1] + vv * j.vv[1],
      0 + uu * j.uu[2] + uv * j.uv[2] + vv * j.vv[2],
    ],
  };
}
