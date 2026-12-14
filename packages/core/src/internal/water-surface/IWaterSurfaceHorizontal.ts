import type { IWaterSurfacePlanPoint } from "./IWaterSurfacePlanPoint";

/**
 * The inverse residual at a trial rest offset with the symmetric horizontal
 * Jacobian entries there.
 */
export interface IWaterSurfaceHorizontal extends IWaterSurfacePlanPoint {
  xx: number;
  xz: number;
  zz: number;
}
