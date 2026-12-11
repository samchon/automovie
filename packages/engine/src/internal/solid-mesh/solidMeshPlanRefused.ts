import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshPlanConstructionError,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";

/** Refuse a plan for a cause other than a triangle leaving the partition. */
export function solidMeshPlanRefused(
  failure: string | IAutoMovieResult.IFailure<IAutoMovieGeometryError>,
): IAutoMovieResult.IFailure<IAutoMovieSolidMeshPlanConstructionError> {
  const result: IAutoMovieResult.IFailure<IAutoMovieGeometryError> =
    typeof failure === "string" ? refuseGeometry("mesh", failure) : failure;
  const tag = (error: IAutoMovieGeometryError): IAutoMovieSolidMeshPlanConstructionError => ({ ...error, type: "construction" });
  return {
    success: false,
    errors: result.errors.map(tag),
    ...(result.warnings === undefined ? {} : { warnings: result.warnings.map(tag) }),
  };
}
