import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/**
 * Read the unit normal of the plane spanned by `j`'s normal and image of `e`.
 *
 * A failed normalization returns [0,0,0].
 */
export function solidRailPlane(j: IAutoMovieSolidSurface.IJet, e: readonly [number, number]): AutoMovieVector3Tuple {
  const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.combine([
    [e[0], j.u],
    [e[1], j.v],
  ]);
  return AutoMovieEngineSolidVector.unit(AutoMovieEngineSolidVector.cross(AutoMovieEngineSolidVector.cross(j.u, j.v), d)) ?? [0, 0, 0];
}
