import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";
import { keyHumanPath } from "./keyHumanPath";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanPathError } from "./prepareHumanPathError";

/*
 * A rigid path's keys between two seconds it rests at, placed so that the
 * curves the evaluator reads through them keep the path within the film's
 * refinement.
 */
export function prepareHumanPathKeys(
  path: (seconds: number) => IAutoMovieRigidTransform,
  from: number,
  to: number,
): IHumanPathKey[] {
  return keyHumanPath(
    path,
    placeHumanKeys({
      times: [from, to],
      error: (times: readonly number[]): ((seconds: number) => number) =>
        prepareHumanPathError(path, times),
    }),
  );
}
