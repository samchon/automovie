import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineSolidVector as Vector } from "../../geometry/AutoMovieEngineSolidVector";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";

/** Compose the owner's two-jet with the boundary's chart curve. */
export function carrySolidBlendRailOn(surface: IAutoMovieSolidSurface, curve: ICarrySolidBlendRailCurve) {
  const j = surface.jet(...curve.p);
  const [du, dv] = curve.d1;
  const [ddu, ddv] = curve.d2;
  return {
    p: j.p,
    d1: Vector.combine([
      [du, j.u],
      [dv, j.v],
    ]),
    d2: Vector.combine([
      [du * du, j.uu],
      [2 * du * dv, j.uv],
      [dv * dv, j.vv],
      [ddu, j.u],
      [ddv, j.v],
    ]),
  };
}
