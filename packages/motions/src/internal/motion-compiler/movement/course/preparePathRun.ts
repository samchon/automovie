import { AutoMovieCoreMotionProfile } from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCoursePath,
  IAutoMovieMotionInterval,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";
import { refuseMovement } from "../refuseMovement";

/**
 * Prepare how far along its path a trip has come at a film second.
 *
 * A limited run is the seven-segment double-S profile of
 * `AutoMovieCoreMotionProfile` (Biagiotti and Melchiorri 2008, section 3.4).
 * Marks are joined at an even speed, as they are declared.
 *
 * @param run The run or the marks.
 * @param location Where a finding lies.
 * @returns The run's span, its two ends and its distance reader, or a finding
 *   for limits the profile refuses or marks out of film order.
 */
export function preparePathRun(
  run: IAutoMovieMotionCoursePath["run"],
  location: IAutoMovieErrorLocation,
): MovementResult<{
  readonly span: IAutoMovieMotionInterval;
  readonly ends: readonly { readonly axis: string; readonly value: number }[];
  readonly head: (t: number) => number;
}> {
  if (!isMarks(run)) {
    const planned: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
      locateMovementFindings(
        AutoMovieCoreMotionProfile.prepare({ ...run, type: "jerk-limited" }),
        "$input.course.run",
        location,
      );
    if (!planned.success) return planned;
    const profile: IAutoMovieMotionProfile.IPlan = planned.value;
    return {
      ...planned,
      value: {
        span: { start: profile.start, end: profile.end },
        ends: [
          { axis: "run.from", value: run.from },
          { axis: "run.to", value: run.to },
        ],
        head: (t: number): number => profile.at(t).value,
      },
    };
  }

  const marks: readonly IAutoMovieMotionCoursePath.IMark[] = run;
  if (marks.length === 0)
    return refuseMovement(
      {
        kind: "type",
        path: "$input.course.run",
        value: 0,
        expected: "at least one mark",
        reason: "The trip passes no mark.",
        fix: "Give a distance and its film second.",
        location,
      },
      null,
    );
  const late: number = marks.findIndex(
    ({ time }, index: number): boolean =>
      index > 0 && !(time > marks[index - 1]!.time),
  );
  if (late > 0)
    return refuseMovement(
      {
        kind: "temporal",
        path: `$input.course.run[${late}].time`,
        value: marks[late]!.time,
        expected: "a film second after the mark before it",
        reason: "The marks are out of film order.",
        fix: "Order the marks by increasing seconds.",
        location: { ...location, filmTime: marks[late]!.time },
      },
      null,
    );
  return {
    success: true,
    value: {
      span: { start: marks[0]!.time, end: marks.at(-1)!.time },
      ends: marks.map(({ distance }, index: number) => ({
        axis: `run[${index}].distance`,
        value: distance,
      })),
      head: (t: number): number => {
        const next: number = marks.findIndex(({ time }): boolean => t < time);
        if (next === 0) return marks[0]!.distance;
        if (next < 0) return marks.at(-1)!.distance;
        const from: IAutoMovieMotionCoursePath.IMark = marks[next - 1]!;
        const to: IAutoMovieMotionCoursePath.IMark = marks[next]!;
        return (
          from.distance +
          ((to.distance - from.distance) * (t - from.time)) /
            (to.time - from.time)
        );
      },
    },
  };
}

function isMarks(
  run: IAutoMovieMotionCoursePath["run"],
): run is readonly IAutoMovieMotionCoursePath.IMark[] {
  return Array.isArray(run);
}
