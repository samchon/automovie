import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

export function solidMeshWriteOutward(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
  const readJet1:
    | ((
        station: number,
        phase: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = surface.jet1;
  const jet: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
    readJet1 !== undefined ? readJet1(u, v) : surface.jet(u, v);
  if (!jet.success) return jet;
  const value: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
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
