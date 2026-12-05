import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A projectile's displacement since its take-off.
 */
export function prepareDisplacement(
  start: number,
  v: IAutoMovieVector3,
  g: number,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 => {
    const tau: number = t - start;
    return {
      x: v.x * tau,
      y: v.y * tau - (g * tau * tau) / 2,
      z: v.z * tau,
    };
  };
}
