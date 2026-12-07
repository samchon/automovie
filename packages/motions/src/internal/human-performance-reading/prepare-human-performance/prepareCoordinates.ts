import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture-curves/IPrepareHumanKnotTrajectoryTrajectory";
import type { PrepareHumanAdaptiveKnotsTolerance } from "../../posture-curves/PrepareHumanAdaptiveKnotsTolerance";
import { prepareHumanAdaptiveKnots } from "../../posture-curves/prepareHumanAdaptiveKnots";
import { FINEST } from "./FINEST";

/**
 * Fit a hand's coordinates over each action interval using only that interval's
 * frames.
 */
export function prepareCoordinates(
  person: IAutoMovieMotionHumanSegment.IPerson,
  start: number,
  end: number,
  coordinates: (t: number) => readonly number[],
  handoffs: readonly number[],
): (t: number) => readonly number[] {
  // The norm of three coordinate errors of size e is at most sqrt(3)e.
  const tolerance: PrepareHumanAdaptiveKnotsTolerance = {
    kind: "absolute",
    absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / (1000 * Math.sqrt(3)),
  };
  const breaks: readonly number[] = [...person.segments, ...person.overlays]
    .flatMap((segment: IAutoMovieMotionHumanSegment): number[] => [
      segment.entryTime,
      segment.end,
    ])
    .filter((time: number): boolean => start < time && time < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== all[i - 1],
    );
  if (breaks.length === 0) {
    const { trajectory } = prepareHumanAdaptiveKnots({
      start,
      end,
      evaluate: coordinates,
      tolerance,
      finest: FINEST,
      requiredTimes: handoffs,
    });
    return (t: number): readonly number[] => trajectory.position(t);
  }
  const times: readonly number[] = [start, ...breaks, end];
  const trajectories: IPrepareHumanKnotTrajectoryTrajectory[] = [];
  let opening: readonly number[] = coordinates(start);
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const intervalStart: number = times[i]!;
    const intervalEnd: number = times[i + 1]!;
    const first: readonly number[] = opening;
    const last: readonly number[] = coordinates(intervalEnd);
    trajectories.push(
      prepareHumanAdaptiveKnots({
        start: intervalStart,
        end: intervalEnd,
        evaluate: (t: number): readonly number[] =>
          t === intervalStart
            ? first
            : t === intervalEnd
              ? last
              : coordinates(t),
        tolerance,
        finest: FINEST,
        requiredTimes: handoffs,
      }).trajectory,
    );
    opening = last;
  }
  const timeAt = (index: number): number => breaks[index]!;
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(breaks.length, timeAt);
  return (t: number): readonly number[] =>
    trajectories[after(t)]!.position(t);
}
