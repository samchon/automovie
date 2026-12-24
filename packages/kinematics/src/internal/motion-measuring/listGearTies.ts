import {
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IGearTie } from "./IGearTie";
import type { IMovedBody } from "./IMovedBody";
import { heldCoordinate } from "./heldCoordinate";

/**
 * List what the couplings of a rig pass on between its coordinates at one moment.
 *
 * A coupling that holds what follows passes nothing on, and neither does a loop, whose force this does
 * not find. At a corner of a law counts the side to which the leader moves.
 *
 * @param values The value of each coordinate.
 */
export function listGearTies(
  rig: IAutoMovieResolvedRig,
  { freedoms }: Pick<IMovedBody, "freedoms">,
  values: Float64Array,
): readonly IGearTie[] {
  const { followerOf, followersOf } = AutoMovieGeometryRigRoomOperations;
  const rates: Float64Array = Float64Array.from(
    freedoms,
    (freedom) => freedom?.rate ?? 0,
  );
  return rig.couplings.flatMap((coupling): readonly IGearTie[] => {
    const [follower] = followersOf(coupling);
    if (follower === undefined || heldCoordinate(coupling) !== null) return [];
    const { slopes } = followerOf(rig, coupling, follower, values, rates)!;
    const terms: readonly (readonly [coordinate: number, factor: number])[] = [
      [follower, 1] as const,
      ...slopes.map(({ leader, falling, growing }) => [leader, -(rates[leader]! < 0 ? falling : growing)] as const),
    ].flatMap(([coordinate, factor]) => {
      const freedom = freedoms[coordinate];
      // A channel moves no link, so no load goes through it.
      return freedom ? [[coordinate, freedom.slides ? factor : factor * AutoMovieGeometryRotationOperations.RAD2DEG] as const] : [];
    });
    if (terms.length < 2) return [];
    const size: number = Math.max(...terms.map(([, factor]) => Math.abs(factor)));
    return [{ coordinates: terms.map(([coordinate]) => coordinate), factors: terms.map((
      [, factor],
    ) => factor / size) }];
  });
}
