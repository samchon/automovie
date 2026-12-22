import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";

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
    | undefined = solidSurfaceJet1.get(surface);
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
