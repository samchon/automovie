import { preparePhysicalShapeNormal as internalPreparePhysicalShapeNormal } from "../internal/physical-shape/normal/preparePhysicalShapeNormal";
import { castPhysicalShapeRay as internalCastPhysicalShapeRay } from "../internal/physical-shape/ray/castPhysicalShapeRay";
import { preparePhysicalShapeCast as internalPreparePhysicalShapeCast } from "../internal/physical-shape/ray/preparePhysicalShapeCast";

/** Shared physical shape operations. */
export namespace AutoMovieGeometryPhysicalShapeOperations {
  export const castPhysicalShapeRay = internalCastPhysicalShapeRay;
  export const preparePhysicalShapeCast = internalPreparePhysicalShapeCast;
  export const preparePhysicalShapeNormal = internalPreparePhysicalShapeNormal;
}
