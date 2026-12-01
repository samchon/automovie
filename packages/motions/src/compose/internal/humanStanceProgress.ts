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
  return (t: number): number =>
    AutoMovieEngineMotionSampling.minimumJerkShare(
      Math.min(1, Math.max(0, (t - start) / duration)),
    );
}
