import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A named axis's unit vector in the joint frame. */
export function readXpbdJointAxisUnit(
  axis: IAutoMoviePhysicalJointAxis["axis"],
): IAutoMovieVector3 {
  return {
    x: axis === "x" ? 1 : 0,
    y: axis === "y" ? 1 : 0,
    z: axis === "z" ? 1 : 0,
  };
}
