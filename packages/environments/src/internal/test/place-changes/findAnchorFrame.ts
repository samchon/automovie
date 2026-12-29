import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";
import { placePath } from "./placePath";

/** The world frame of a named anchor, or `undefined` where the place has none. */
export function findAnchorFrame(
  { compiler, environment }: IPlaceReading,
  path: readonly string[],
): IAutoMovieRigidTransform | undefined {
  if (environment === null) return undefined;
  const name: string = placePath(path);
  return compiler.environment
    .anchors(environment)
    .value?.find((one) => placePath(one.path) === name)?.frame;
}
