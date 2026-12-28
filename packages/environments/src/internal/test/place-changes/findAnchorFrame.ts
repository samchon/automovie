import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";

/** The world frame of a named anchor, or `undefined` where the place has none. */
export function findAnchorFrame(
  { compiler, environment }: IPlaceReading,
  path: readonly string[],
): IAutoMovieRigidTransform | undefined {
  if (environment === null) return undefined;
  const name: string = path.join("/");
  return compiler.environment
    .anchors(environment)
    .value?.find((one) => one.path.join("/") === name)?.frame;
}
