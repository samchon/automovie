import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

/** Admit and copy exactly the required source derivative orders. */
export function finish(
  geometry: IAutoMovieConicArcField.IGeometry<IAutoMovieConicFieldJet.IJet>,
  ray: IAutoMovieConicArc.IRay,
): IAutoMovieResult.ISuccess<IAutoMovieConicArcField.IReading, IAutoMovieGeometryError> {
  return {
    success: true,
    value: {
      point: [[...geometry.point[0]], [...geometry.point[1]]],
      tangent: [
        [geometry.tangent[0][0], geometry.tangent[0][1], geometry.tangent[0][2]],
        [geometry.tangent[1][0], geometry.tangent[1][1], geometry.tangent[1][2]],
      ],
      radial: [...ray.radial],
      logCurvature: ray.logCurvature,
    },
  };
}
