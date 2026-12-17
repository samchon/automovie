import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { gridSolidMeshRegular } from "./gridSolidMeshRegular";

/*
 * Copy one coherent reading before a subsequent source call can reuse its
 * storage.
 */
export function gridSolidMeshCopy(
  jet: IAutoMovieSolidSurface.IJet,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> {
  const error: ReturnType<typeof gridSolidMeshRegular> = gridSolidMeshRegular(
    jet,
  );
  if (error) return error;
  function copy(value: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [value[0], value[1], value[2]];
  }
  return {
    success: true,
    value: {
      p: copy(jet.p),
      u: copy(jet.u),
      v: copy(jet.v),
      uu: copy(jet.uu),
      uv: copy(jet.uv),
      vv: copy(jet.vv),
    },
  };
}
