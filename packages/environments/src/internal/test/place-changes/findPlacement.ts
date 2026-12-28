import type { IAutoMovieEnvironment } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";

/** The placed thing of a path, or `undefined` where none stands. */
export function findPlacement(
  { environment }: IPlaceReading,
  path: readonly string[],
): IAutoMovieEnvironment.IPlacement | undefined {
  const name: string = path.join("/");
  return environment?.placements.find((one) => one.path.join("/") === name);
}
