import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

export function createConstructionWidthsFailure(
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return refuseGeometry("construction", reason);
}
