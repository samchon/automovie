import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The centre's parabola by the seconds flown.
 */
export function prepareForceExchangePath(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  g: number,
): (flown: number) => IAutoMovieVector3 {
  return (flown: number): IAutoMovieVector3 => ({
    x: from.x + velocity.x * flown,
    y: from.y + velocity.y * flown - (g * flown * flown) / 2,
    z: from.z + velocity.z * flown,
  });
}
