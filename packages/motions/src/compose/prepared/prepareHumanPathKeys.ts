import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";
import { prepareKeyHumanPath } from "./keyHumanPath";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanPathError } from "./prepareHumanPathError";

/*
 * A rigid path's keys between two seconds it rests at, placed so that the
 * curves the evaluator reads through them keep the path within the film's
 * refinement.
 */
export function prepareHumanPathKeys(
  path: (t: number) => IAutoMovieRigidTransform,
  start: number,
  end: number,
): IHumanPathKey[] {
  return prepareKeyHumanPath(path)(
    placeHumanKeys({
      times: [start, end],
      error: prepareHumanPathError(path),
    }),
  );
}
