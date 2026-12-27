import {
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IGearTie } from "./IGearTie";
import type { IMovedBody } from "./IMovedBody";
import { heldCoordinate } from "./heldCoordinate";
import { independentTies } from "./independentTies";
import { tieLoop } from "./tieLoop";

/**
 * List what the couplings of a rig pass on between its coordinates at one moment.
 *
 * A gear passes a load on by its ratio, and a closed loop of joints by how its joints move each other in
 * each direction that it holds. A coupling that holds what follows passes nothing on. At a corner of a law
 * counts the side to which the leader moves.
 *
 * @param values The value of each coordinate.
 * @param isHeld Whether something that is no strength holds a coordinate. It takes whatever comes to it, so
 *   no tie names it.
 * @param isOpen Whether a closed loop, by the number of its coupling, holds nothing any more.
 */
export function listGearTies(
  rig: IAutoMovieResolvedRig,
  moved: IMovedBody,
  values: Float64Array,
  isHeld: (coordinate: number) => boolean,
  isOpen: (coupling: number) => boolean,
): readonly IGearTie[] {
  const { followerOf, followersOf } = AutoMovieGeometryRigRoomOperations;
  const { freedoms } = moved;
  const rates: Float64Array = Float64Array.from(
    freedoms,
    (freedom) => freedom?.rate ?? 0,
  );
  const rows = rig.couplings.flatMap((
    coupling,
    index,
  ): readonly Float64Array[] => {
    if (coupling.type === "loop")
      return isOpen(index) ? [] : tieLoop(rig, moved, coupling);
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
    const row: Float64Array = new Float64Array(freedoms.length);
    for (const [coordinate, factor] of terms) row[coordinate]! += factor;
    return [row];
  });
  return independentTies(
    rows.map((row) =>
      row.map((factor, coordinate) => (isHeld(coordinate) ? 0 : factor)),
    ),
  );
}
