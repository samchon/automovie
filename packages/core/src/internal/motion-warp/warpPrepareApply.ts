import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bind a world translation to apply by weight to a live world point.
 */
export function warpPrepareApply(
  warp: IAutoMovieMotionWarp.IDisplacement,
): (point: IAutoMovieVector3, weight: number) => IAutoMovieVector3 {
  const { x, y, z }: IAutoMovieVector3 = warp.translation;
  return (point: IAutoMovieVector3, weight: number): IAutoMovieVector3 => ({
    x: point.x + x * weight,
    y: point.y + y * weight,
    z: point.z + z * weight,
  });
}
