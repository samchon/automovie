import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function solidMeshWriteOutward(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): AutoMovieVector3Tuple {
  const jet: IAutoMovieSolidSurface.IJet = surface.jet(u, v);
  const value: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    jet.u,
    jet.v,
  );
  return [
    value[0] * surface.orientation,
    value[1] * surface.orientation,
    value[2] * surface.orientation,
  ];
}
