import { IAutoMovieConstraintViolation } from "@automovie/interface";

/**
 * A delegated validator's violation with its `$input` root moved to `root`.
 */
export function reRooted(
  item: IAutoMovieConstraintViolation,
  root: string,
): IAutoMovieConstraintViolation {
  return {
    ...item,
    path: item.path.replace("$input", root),
  };
}
