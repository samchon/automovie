import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read the rotating-frame acceleration in metres per second squared. */
export function coastAcceleration(
  p: IAutoMovieVector3,
  v: IAutoMovieVector3,
  rateSquared: number,
  twiceRate: number,
): IAutoMovieVector3 {
  return {
    x: -rateSquared * p.x,
    y: 3 * rateSquared * p.y + twiceRate * v.z,
    z: -twiceRate * v.y,
  };
}
