import type { IAutoMovieEnvironment } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";
import { placePath } from "./placePath";

/** The placed thing of a path, or `undefined` where none stands. */
export function findPlacement(
  { environment }: IPlaceReading,
  path: readonly string[],
): IAutoMovieEnvironment.IPlacement | undefined {
  const name: string = placePath(path);
  return environment?.placements.find((one) => placePath(one.path) === name);
}
