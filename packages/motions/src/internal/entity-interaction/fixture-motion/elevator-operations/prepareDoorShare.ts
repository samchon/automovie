import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * A door's share of the way from one state to the other over its time, held
 * outside it, on the minimum-jerk profile (Flash and Hogan 1985).
 */
export function prepareDoorShare(
  duration: number,
): (start: number, t: number) => number {
  const {
    share,
  }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  return (start: number, t: number): number => share((t - start) / duration);
}
