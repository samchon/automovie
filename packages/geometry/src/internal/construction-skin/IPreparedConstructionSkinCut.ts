import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/**
 * Prepared skin cut together with lower-order root readers that avoid
 * second-order surface jets and implicit curvature derivatives when only the
 * cut station, 3D point, or first-order phase derivative is needed.
 */
export interface IPreparedConstructionSkinCut {
  readonly cut: IAutoMovieConstructionSkinCut.ICut;
  pointAt(
    psi: number,
  ): IAutoMovieResult<
    { readonly station: number; readonly point: AutoMovieVector3Tuple },
    IAutoMovieGeometryError,
    null
  >;
  jet1At(
    psi: number,
  ): IAutoMovieResult<
    {
      readonly station: number;
      readonly first: number;
      readonly jet1: ISolidSurfaceJet1;
    },
    IAutoMovieGeometryError,
    null
  >;
}
