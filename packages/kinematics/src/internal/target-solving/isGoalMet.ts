import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import { prepareLack } from "../contact-resting/prepareLack";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether a pose meets a goal with the tolerance that the goal states itself, as its solve judges it.
 *
 * @param pieces The movement that gives what the goal keeps from other moments.
 * @param index Number of the goal.
 * @returns `false` too for a goal in neither metres nor degrees, which is not judged here.
 */
export function isGoalMet(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  index: number,
  pose: IAutoMovieResolvedPose,
  second: number,
): boolean {
  const { staging } = timed;
  const { statement } = staging.statements[index]!;
  const own = statement.type === "goal" ? statement.aim.tolerance : undefined;
  const { distance, angle } = {
    ...staging.staging.tolerance,
    ...(typeof own === "number" ? { distance: own, angle: own } : own),
  };
  const lack = prepareLack(timed, pieces, index)(pose, second, "left");
  if (!lack.success) return false;
  const { m, deg } = lack.value;
  return (m !== null ||
    deg !== null) &&
    (m?.left ??
    0) <= distance &&
    (deg?.left ??
    0) <= angle;
}
