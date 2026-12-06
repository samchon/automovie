import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * How much the body is walking at a second: it gathers over a span from one
 * second and sheds over another from a later one.
 */
export function prepareWalkRootAmount(
  start: number,
  gathers: number,
  stop: number,
  sheds: number,
): (t: number) => number {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    const up: number = share((t - start) / gathers);
    const down: number = 1 - share((t - stop) / sheds);
    return Math.max(0, Math.min(1, Math.min(up, down)));
  };
}
