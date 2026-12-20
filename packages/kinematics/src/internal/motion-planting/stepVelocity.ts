import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The foot's mean velocity over one sample step, from its swing sample to its
 * first stance sample.
 */
export function stepVelocity(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  duration: number,
): IAutoMovieVector3 {
  return {
    x: (to.x - from.x) / duration,
    y: (to.y - from.y) / duration,
    z: (to.z - from.z) / duration,
  };
}
