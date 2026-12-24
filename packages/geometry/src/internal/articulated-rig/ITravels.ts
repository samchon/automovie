import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { TellPose } from "./TellPose";

/**
 * Every one-axis joint's value from the travels given, by place, and their
 * places in the order the caller gave them.
 *
 * With `tell` the answer always has values: each joint stands where it was asked
 * to, and what the rig does not allow of that is told.
 */
export type ITravels = (
  travels: readonly (number | undefined)[],
  order: readonly number[],
  tell?: TellPose,
) => IAutoMovieResult<readonly (number | undefined)[], IAutoMovieConstraintError, null>;
