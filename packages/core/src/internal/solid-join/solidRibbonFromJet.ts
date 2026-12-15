import type {
  IAutoMovieBlendCrossJet,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

/** Project a previously admitted surface jet onto the chosen rail direction. */
export function solidRibbonFromJet(
  j: IAutoMovieSolidSurface.IJet,
  du: number,
  dv: number,
  a: number,
): IAutoMovieBlendCrossJet {
  return {
    point: j.p,
    first: AutoMovieCoreSolidVector.combine([
      [a * du, j.u],
      [a * dv, j.v],
    ]),
    second: AutoMovieCoreSolidVector.combine([
      [a * a * du * du, j.uu],
      [2 * a * a * du * dv, j.uv],
      [a * a * dv * dv, j.vv],
    ]),
  };
}
