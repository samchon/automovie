import type { IAutoMovieViewAxis } from "@automovie/interface";

import type { V } from "./V";

/*
 * Original target arithmetic, affine path origins and qualified chart priors.
 * Target compensation changes evaluation of the same P, never its geometry.
 * Coordinate priors remain distinct from full relieved-source inversion.
 */
/*
 * Constant caliper path map with the original section directions and
 * derivative law.
 */
export interface IHumanF1RootAffine {
  /*
   * Transform only the path origin and its actual derivatives; keep
   * original section bases.
   */
  axis(
    prior: IAutoMovieViewAxis.IAxis,
    translation: V,
  ): IAutoMovieViewAxis.IAxis;
}
