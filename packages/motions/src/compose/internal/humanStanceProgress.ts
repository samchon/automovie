import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The minimum-jerk progress over a window at a second, held at both ends.
 */
export function prepareHumanStanceProgress({
  start,
  end,
}: {
  start: number;
  end: number;
}): (t: number) => number {
  if (!(end > start)) return (t: number): number => (t >= end ? 1 : 0);
  const duration: number = end - start;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number =>
    share(Math.min(1, Math.max(0, (t - start) / duration)));
}
