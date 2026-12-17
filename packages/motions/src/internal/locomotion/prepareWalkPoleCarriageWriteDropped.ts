import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * How far a prop is lowered to a plant at a second.
 */
export function prepareWalkPoleCarriageWriteDropped(
  time: number,
): (
  t: number,
) => number {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(time > 0 ? Math.min(1, Math.max(0, t / time)) : 1);
}
