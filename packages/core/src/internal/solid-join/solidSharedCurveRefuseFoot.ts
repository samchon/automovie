import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/** Refuse a foot reading with its reason. */
export function solidSharedCurveRefuseFoot(
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return refuseGeometry("construction", reason);
}
