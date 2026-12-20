import { mapGeometryFailureReason as internalMapGeometryFailureReason } from "../internal/geometry-result/mapGeometryFailureReason";
import { readGeometryFailureReason as internalReadGeometryFailureReason } from "../internal/geometry-result/readGeometryFailureReason";
import { refuseGeometry as internalRefuseGeometry } from "../internal/geometry-result/refuseGeometry";

/** Shared result operations. */
export namespace AutoMovieGeometryResultOperations {
  export const mapGeometryFailureReason = internalMapGeometryFailureReason;
  export const readGeometryFailureReason = internalReadGeometryFailureReason;
  export const refuseGeometry = internalRefuseGeometry;
}
