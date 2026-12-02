import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanPathKey } from "./IHumanPathKey";
import { prepareKeyHumanPath } from "./keyHumanPath";
import { placeHumanKeys } from "./placeHumanKeys";
import { prepareHumanPathError } from "./prepareHumanPathError";

/*
 * A rigid path's keys over its sorted stop seconds, including both ends.
 * Refine the combined curves using the same stop tangents as the evaluator.
 */
export function prepareHumanPathKeys(
  path: (t: number) => IAutoMovieRigidTransform,
  stops: readonly number[],
): IHumanPathKey[] {
  return prepareKeyHumanPath(path, stops)(
    placeHumanKeys({
      times: stops,
      error: prepareHumanPathError(path, stops),
    }),
  );
}
