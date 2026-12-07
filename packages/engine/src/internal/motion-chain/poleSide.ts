import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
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
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.target,
    root,
  );
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.pole,
    root,
  );
  const across: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(line) <= NONE
      ? side
      : AutoMovieEngineVector3.subtract(
          side,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(side, line) /
              AutoMovieEngineVector3.dot(line, line),
          ),
        );
  return AutoMovieEngineVector3.length(across) <= NONE
    ? null
    : AutoMovieEngineVector3.normalize(across);
}
