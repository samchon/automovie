import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/**
 * The coordinate whose load a coupling bears, or `null` when it bears none.
 *
 * A sum with a range lets its coordinates move, so it bears nothing.
 */
export function heldCoordinate(
  coupling: AutoMovieGeometryRigRoomOperations.RigCoupling,
): number | null {
  if (coupling.type === "sum")
    return coupling.holds !== undefined && AutoMovieGeometryRigRoomOperations.followersOf(coupling).includes(coupling.holds) ? coupling.holds : null;
  return (coupling.type === "table" || coupling.type === "rod") && coupling.holds
    ? coupling.follower
    : null;
}
