import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ICoordinateRule } from "./ICoordinateRule";

/** Give every coordinate that follows others its value. The rules stand behind those that they read. */
export function setCoordinates(
  rig: IAutoMovieResolvedRig,
  rules: readonly ICoordinateRule[],
  values: Float64Array,
): void {
  for (const { coordinate, coupling } of rules)
    values[coordinate] =
      AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, coordinate, values)!.value;
}
