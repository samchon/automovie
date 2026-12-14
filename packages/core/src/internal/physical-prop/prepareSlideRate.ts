import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Apply the slope's pull and oppose the transverse slide's velocity. */
export function prepareSlideRate(
  downhill: IAutoMovieVector3,
  grip: number,
): (
  t: number,
  x: readonly number[],
) => IAutoMovieIntegrateMotionTrajectory.IRate {
  return (
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const speed: number = Math.hypot(x[3]!, x[4]!, x[5]!);
    const divisor: number = speed === 0 ? 1 : speed;
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        downhill.x - grip * (x[3]! / divisor),
        downhill.y - grip * (x[4]! / divisor),
        downhill.z - grip * (x[5]! / divisor),
      ],
    };
  };
}
