import { preparePhysicalShapeNormal as internalPreparePhysicalShapeNormal } from "../internal/physical-shape/normal/preparePhysicalShapeNormal";
import { castPhysicalShapeRay as internalCastPhysicalShapeRay } from "../internal/physical-shape/ray/castPhysicalShapeRay";

/** Shared physical shape operations. */
export namespace AutoMovieGeometryPhysicalShapeOperations {
  export const castPhysicalShapeRay = internalCastPhysicalShapeRay;
  export const preparePhysicalShapeNormal = internalPreparePhysicalShapeNormal;
}
