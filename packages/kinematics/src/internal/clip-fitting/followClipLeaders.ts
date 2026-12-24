import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";

/**
 * Set every coordinate that always follows others in the rig.
 *
 * A follower may lead the next one, so all are read again as often as there are followers.
 *
 * @param below Only leaders and followers of links with a smaller number are read. Absent, all.
 */
export function followClipLeaders(
  rig: IAutoMovieResolvedRig,
  values: Float64Array,
  below: number = Infinity,
): void {
  const led: readonly ILedCoordinate[] = listLedCoordinates(rig).filter((
    { follower, leaders },
  ) =>
    leaders.every((leader) => rig.coordinates[leader]!.link < below) && rig.coordinates[follower]!.link <= below);
  for (let round: number = 0; round < led.length; ++round)
    for (const { coupling, follower } of led)
      values[follower] =
        AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!.value;
}
