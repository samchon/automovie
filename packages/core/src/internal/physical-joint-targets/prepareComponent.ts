import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The reader of one named component.
 */
export function prepareComponent(
  axis: IAutoMoviePhysicalJointAxis["axis"],
): (v: IAutoMovieVector3) => number {
  return axis === "x" ? (v) => v.x : axis === "y" ? (v) => v.y : (v) => v.z;
}
