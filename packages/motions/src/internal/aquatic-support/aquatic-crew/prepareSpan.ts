import { AutoMovieCoreMotionSampling } from "@automovie/core";

/**
 * Continuous, bounded progress along one authored stage.
 */
export function prepareSpan(
  start: number,
  end: number,
): (t: number) => number {
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const span: number = end - start;
  return (t: number): number =>
    share(Math.max(0, Math.min(1, (t - start) / span)));
}
