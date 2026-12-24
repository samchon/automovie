import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ICoordinateRule } from "./ICoordinateRule";

/**
 * Bound every coordinate that follows others.
 *
 * @param low Least value of each coordinate. Those of the followers are written.
 * @param high Greatest value of each. Those of the followers are written.
 * @returns For each rule what its leaders do to it.
 */
export function boundCoordinates(
  rig: IAutoMovieResolvedRig,
  rules: readonly ICoordinateRule[],
  low: Float64Array,
  high: Float64Array,
): readonly AutoMovieGeometryRigRoomOperations.IRigFollowBounds[] {
  return rules.map(({ coordinate, coupling }) => {
    const bounds: AutoMovieGeometryRigRoomOperations.IRigFollowBounds = AutoMovieGeometryRigRoomOperations.boundsOf(rig, coupling, coordinate, low, high)!;
    low[coordinate] = bounds.least;
    high[coordinate] = bounds.most;
    return bounds;
  });
}
