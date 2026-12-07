import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * A rise held to the end, for a push: minimum-jerk over the first 60 % of the
 * stroke.
 *
 * @returns For a stroke share, the signal in [0, 1]; 1 from 60 % of the
 * stroke on.
 */
export function prepareRise(): (u: number) => number {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (u: number): number => share(u / 0.6);
}
