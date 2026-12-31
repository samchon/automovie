import type { IAutoMovieVector3 } from "@automovie/interface";

/** Interpolate in the layout frame before querying the ground. */
export function blendFormationPoint(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  progress: number,
): IAutoMovieVector3 {
  const remaining: number = 1 - progress;
  return {
    x: from.x * remaining + to.x * progress,
    y: from.y * remaining + to.y * progress,
    z: from.z * remaining + to.z * progress,
  };
}
