import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";

/** Give group expansion and the cut the same input, bounds and finding name. */
export function garmentCount(
  path: string,
  value: number,
  minimum: number,
): { count: IAutoMovieGarmentDeclaration.IGroup["count"]; limit: IAutoMovieGarmentLimit } {
  const reason = `the count must be a whole number from ${minimum} to ${MOST_COPIES}`;
  return {
    count: { name: path, value, least: minimum, most: MOST_COPIES, reason },
    limit: { path, value, minimum, maximum: MOST_COPIES, whole: true, reason },
  };
}
