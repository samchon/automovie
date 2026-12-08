import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/**
 * The state of spans of one length at a second, each span holding the seconds
 * from its start up to the next one's.
 */
export function prepareHumanForceExchangeSwingAt(
  spans: readonly IAutoMovieIntegrateMotionTrajectory.ITrajectory[],
  span: number,
): (t: number) => readonly number[] {
  const last: number = spans.length - 1;
  return (t: number): readonly number[] =>
    spans[Math.min(last, Math.max(0, Math.floor(t / span)))]!.at(t).x;
}
