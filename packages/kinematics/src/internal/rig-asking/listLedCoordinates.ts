import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "./ILedCoordinate";

/**
 * List the coordinates of a rig that always follow others, in the order of the couplings.
 *
 * A sum is not among them, because it says of none of its terms that it follows.
 */
export function listLedCoordinates(
  { couplings }: Pick<IAutoMovieResolvedRig, "couplings">,
): readonly ILedCoordinate[] {
  return couplings.flatMap(
    (coupling: AutoMovieGeometryRigRoomOperations.RigCoupling): readonly ILedCoordinate[] =>
      coupling.type === "sum"
        ? []
        : AutoMovieGeometryRigRoomOperations.followersOf(coupling).map((follower) => ({
            coupling,
            follower,
            leaders: AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower),
          })),
  );
}
