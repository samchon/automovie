import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/**
 * The trajectory field a distance falls on: the leg whose span holds it, or the
 * samples of a timed trajectory.
 */
export function prepareField(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => string {
  if (trajectory.profile === null) return (): string => "trajectory.samples";
  const spansBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      trajectory.legSpans.length,
      (at: number): number => trajectory.legSpans[at]!.from,
    );
  return (distance: number): string => {
    const index: number = Math.max(0, spansBy(distance) - 1);
    return `trajectory.legs[${index}].reverse`;
  };
}
