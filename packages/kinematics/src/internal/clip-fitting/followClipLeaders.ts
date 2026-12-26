import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";

/**
 * Set coordinates that always follow others in the rig.
 *
 * @param led The followers, each behind all that leads it, as `orderClipLeaders` lists them.
 */
export function followClipLeaders(
  rig: IAutoMovieResolvedRig,
  led: readonly ILedCoordinate[],
  values: Float64Array,
): void {
  for (const { coupling, follower } of led)
    values[follower] =
      AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!.value;
}
