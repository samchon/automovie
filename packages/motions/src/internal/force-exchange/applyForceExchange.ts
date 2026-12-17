import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A 3x3 tensor applied to a vector.
 */
export function applyForceExchange(
  tensor: number[][],
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: tensor[0]![0]! * v.x + tensor[0]![1]! * v.y + tensor[0]![2]! * v.z,
    y: tensor[1]![0]! * v.x + tensor[1]![1]! * v.y + tensor[1]![2]! * v.z,
    z: tensor[2]![0]! * v.x + tensor[2]![1]! * v.y + tensor[2]![2]! * v.z,
  };
}
