import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/AutoMovieCoreSolidVector";

export function solidMeshWriteOutward(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const jet = surface.jet(u, v);
  if (!jet.success) return jet;
  const value: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    jet.value.u,
    jet.value.v,
  );
  return {
    ...jet,
    value: [
      value[0] * surface.orientation,
      value[1] * surface.orientation,
      value[2] * surface.orientation,
    ],
  };
}
