import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import type { IMotionTrajectoryPathLeg } from "../geometry/IMotionTrajectoryPathLeg";
import type { ISmoothedMotionTrajectory } from "./ISmoothedMotionTrajectory";
import { prepareSmoothMotionTrajectoryJerk } from "./prepareSmoothMotionTrajectoryJerk";
import { readMotionTrajectoryJerkWindow } from "./readMotionTrajectoryJerkWindow";
import { refuseTrajectory } from "./refuseTrajectory";

/**
 * Admit a trajectory's jerk cap and average its profile: the cap must be
 * positive, the trajectory must start and end at rest, since a window over a
 * moving start or end would set the entity off late or overrun its end, and
 * every pause must outlast the window, or the entity would not have come to
 * rest before it sets off again.
 */
export function prepareJerkedMotionTrajectory(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  profile: IAutoMovieSpeedProfile.IProfile,
  marks: readonly number[] | undefined,
  legs: readonly IMotionTrajectoryPathLeg[],
): ISmoothedMotionTrajectory {
  const jerk: number = trajectory.jerk!;
  const fix: string =
    "start and end the trajectory at rest, give a positive jerk, and pause at least its ramp";
  if (jerk <= 0)
    refuseTrajectory(
      "trajectory.jerk",
      jerk,
      "a jerk cap must be positive",
      fix,
    );
  if ((trajectory.startSpeed ?? 0) !== 0)
    refuseTrajectory(
      "trajectory.startSpeed",
      trajectory.startSpeed,
      "a jerk-capped trajectory starts at rest",
      fix,
      { type: "range", minimum: 0, maximum: 0, unit: "m/s" },
    );
  const last: number =
    marks === undefined ? (trajectory.endSpeed ?? 0) : marks.at(-1)!;
  if (last !== 0)
    refuseTrajectory(
      marks === undefined
        ? "trajectory.endSpeed"
        : `trajectory.speeds[${marks.length - 1}]`,
      last,
      "a jerk-capped trajectory ends at rest",
      fix,
      { type: "range", minimum: 0, maximum: 0, unit: "m/s" },
    );
  const window: number = readMotionTrajectoryJerkWindow(profile, jerk);
  legs.forEach((row: IMotionTrajectoryPathLeg, index: number): void => {
    const pause: number | undefined = row.leg.pause;
    if (pause !== undefined && pause < window)
      refuseTrajectory(
        `trajectory.legs[${index}].pause`,
        pause,
        `a ${pause} s pause is shorter than the jerk cap's ${window} s ramp`,
        fix,
        { type: "range", minimum: window, maximum: null, unit: "s" },
      );
  });
  return prepareSmoothMotionTrajectoryJerk(profile, window);
}
