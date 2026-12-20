import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read one signed box corner in its local frame. */
export function readPhysicalBoxCorner(
  half: IAutoMovieVector3,
  corner: number,
): IAutoMovieVector3 {
  return {
    x: (corner & 4) === 0 ? -half.x : half.x,
    y: (corner & 2) === 0 ? -half.y : half.y,
    z: (corner & 1) === 0 ? -half.z : half.z,
  };
}
