import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/**
 * The rate of the swing's angle and its rate: the pendulum's, and the pull's
 * drive until it ends.
 */
export function prepareHumanForceExchangeSwingRate(
  k: number,
  end: number,
  drive: number,
): (
  t: number,
  x: readonly number[],
) => IAutoMovieIntegrateMotionTrajectory.IRate {
  return (
    t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => ({
    dx: [x[1]!, k * Math.sin(x[0]!) + (t < end ? drive : 0)],
  });
}
