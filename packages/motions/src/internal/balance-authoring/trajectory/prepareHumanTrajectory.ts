import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTrajectory,
} from "@automovie/interface";

import { prepareHumanTrajectorySolver } from "./prepareHumanTrajectorySolver";

/**
 * Solve a trajectory.
 * Parameter props: The posture builder, the target and the span.
 * Parameter last: Last observable second on the same clock; defaults to the
 * original span end. The solve retains all predecessor knots and both
 * neighbours required by the last cubic. Reads after this instant return
 * its value.
 * Returns: The hips' place along the heading at a second, clamped to the
 * span; a span of no length holds its one solved place.
 */
export function prepareHumanTrajectory(
  props: IAutoMovieMotionHumanTrajectory.IProps,
  last: number = props.end,
): (t: number) => number {
  return prepareHumanTrajectorySolver(props.body, props.yaw).prepare(
    {
      ...props,
      posture: (t: number) =>
        (along: number): IAutoMovieMotionHumanPosture => props.posture(t, along),
    },
    last,
  );
}
