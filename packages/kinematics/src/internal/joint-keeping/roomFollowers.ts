import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Numbers of the coordinates that take their value from others, by the coupling that gives it.
 *
 * Of a sum with one value the last term does, so that all others may move.
 */
export function roomFollowers(
  { couplings }: Pick<IAutoMovieResolvedRig, "couplings">,
): ReadonlyMap<IAutoMovieResolvedRig.ICoupling, number> {
  return new Map(
    couplings.flatMap((coupling) =>
      AutoMovieGeometryRigRoomOperations.followersOf(coupling).slice(-1).map(
        (follower): [IAutoMovieResolvedRig.ICoupling, number] => [
          coupling,
          follower,
        ],
      ),
    ),
  );
}
