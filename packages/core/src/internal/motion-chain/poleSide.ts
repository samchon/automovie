import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IGoal } from "./IGoal";
import { NONE } from "./NONE";

/**
 * The unit direction from the line through the root joint and the target
 * toward the pole; none without a pole, or with one on that line.
 */
export function poleSide(
  goal: IGoal,
  root: IAutoMovieVector3,
): IAutoMovieVector3 | null {
  if (goal.pole === undefined) return null;
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    goal.target,
    root,
  );
  const side: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    goal.pole,
    root,
  );
  const across: IAutoMovieVector3 =
    AutoMovieCoreVector3.length(line) <= NONE
      ? side
      : AutoMovieCoreVector3.subtract(
          side,
          AutoMovieCoreVector3.scale(
            line,
            AutoMovieCoreVector3.dot(side, line) /
              AutoMovieCoreVector3.dot(line, line),
          ),
        );
  return AutoMovieCoreVector3.length(across) <= NONE
    ? null
    : AutoMovieCoreVector3.normalize(across);
}
