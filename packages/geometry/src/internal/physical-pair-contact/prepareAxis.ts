import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

/** Local half-axis and the local X direction for coincident cores. */
export function prepareAxis(
  shape: IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule,
): Float64Array {
  return Float64Array.of(0, shape.kind === "capsule" ? shape.halfLength : 0, 0, 1, 0, 0);
}
