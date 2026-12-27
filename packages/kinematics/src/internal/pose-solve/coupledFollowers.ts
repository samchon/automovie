import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";

import type { IFollower } from "./IFollower";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Find the coordinates that a coupling gives from others, where one of them is unknown.
 *
 * One that is known itself is listed too, because its leaders then have no value but those that
 * give it. A sum has no follower of its own and is a row by itself.
 *
 * A follower stays an unknown beside its leaders, so its own range and its own tolerance bind
 * them as they bind any other coordinate.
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
      .map((follower: number): IFollower => {
        const at = Room.followerOf(rig, coupling, follower, values)!;
        return {
          follower,
          value: at.value,
          part: rig.rig.couplings![index]!.id,
          corner: coupling.type === "swing" || at.slopes.some((
            { falling, growing },
          ) => falling !== growing),
          slopes: (step) => {
            const { slopes } = step === null ? at : Room.followerOf(rig, coupling, follower, values, step)!;
            return slopes.map((
              { leader, falling, growing },
            ): IFollower.ISlope =>
              ({ leader, slope: step !== null && step[leader]! > 0 ? growing : falling }));
          },
        };
      }));
}
