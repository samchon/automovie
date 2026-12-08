import type {
  IAutoMovieBlendCrossJet,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function solidRibbonOf(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
  du: number,
  dv: number,
  a: number,
): IAutoMovieBlendCrossJet {
  const j: IAutoMovieSolidSurface.IJet = surface.jet(u, v);
  return {
    point: j.p,
    first: AutoMovieEngineSolidVector.combine([
      [a * du, j.u],
      [a * dv, j.v],
    ]),
    second: AutoMovieEngineSolidVector.combine([
      [a * a * du * du, j.uu],
      [2 * a * a * du * dv, j.uv],
      [a * a * dv * dv, j.vv],
    ]),
  };
}
