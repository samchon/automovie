import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

/*
 * Whether a shape is a core swept by a ball: a sphere or a capsule.
 */
export function round(
  shape: IAutoMoviePhysicalShape,
): shape is IAutoMoviePhysicalShapeSphere | IAutoMoviePhysicalShapeCapsule {
  return shape.kind === "sphere" || shape.kind === "capsule";
}
