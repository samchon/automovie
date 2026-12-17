import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

export function createConstructionWidthsFailure(
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return refuseGeometry("construction", reason);
}
