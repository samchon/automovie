import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/**
 * Read the unit normal of the plane spanned by `j`'s normal and image of `e`.
 *
 * A failed normalization returns [0,0,0].
 */
export function solidRailPlane(
  j: ISolidSurfaceJet1,
  e: readonly [number, number],
): AutoMovieVector3Tuple {
  const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
    [e[0], j.u],
    [e[1], j.v],
  ]);
  return AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.cross(j.u, j.v), d)) ??
    [0, 0, 0];
}
