import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";

import type { IFollower } from "./IFollower";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Find the coordinates that a coupling gives from others, where one of them is unknown.
 *
 * One that is known itself is listed too, because its leaders then have no value but those that
 * give it. A sum has no follower of its own and is a row by itself.
 *
 * @todo Take followers out of the unknowns and write them from their leaders. The answer is the
 *   same, and the system that is solved is smaller.
 */
export function coupledFollowers(
  { rig, columns }: Pick<IPoseProblem.IBody, "rig" | "columns">,
  values: Float64Array,
): readonly IFollower[] {
  return rig.couplings.flatMap((
    coupling,
    index: number,
  ): readonly IFollower[] =>
    coupling.type === "sum" ? [] : Room.followersOf(coupling)
      .filter((follower: number): boolean => [follower, ...Room.leadersOf(coupling, follower)].some((
        one: number,
      ): boolean => columns[one]! >= 0))
      .map((follower: number): IFollower => ({
        follower,
        value: Room.followerOf(rig, coupling, follower, values)!.value,
        part: rig.rig.couplings![index]!.id,
        slopes: (step) => Room.followerOf(rig, coupling, follower, values, step)!.slopes.map((
          { leader, falling, growing },
        ): IFollower.ISlope =>
          ({ leader, slope: step !== null && step[leader]! > 0 ? growing : falling })),
      })));
}
