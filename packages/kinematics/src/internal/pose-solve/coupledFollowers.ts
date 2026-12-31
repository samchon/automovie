import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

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
  const result: IFollower[] = [];
  const couplings = rig.couplings;
  for (let index: number = 0; index < couplings.length; ++index) {
    const coupling = couplings[index]!;
    if (coupling.type === "sum") continue;
    const followers = AutoMovieGeometryRigRoomOperations.followersOf(coupling);
    for (let f: number = 0; f < followers.length; ++f) {
      const follower: number = followers[f]!;
      let hasUnknown: boolean = columns[follower]! >= 0;
      if (!hasUnknown) {
        const leaders = AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower);
        for (let l: number = 0; l < leaders.length; ++l) {
          if (columns[leaders[l]!]! >= 0) {
            hasUnknown = true;
            break;
          }
        }
      }
      if (!hasUnknown) continue;
      const at = AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!;
      const corner: boolean =
        coupling.type === "swing" ||
        at.slopes.some(({ falling, growing }) => falling !== growing);
      // Away from a corner, every directional slope equals `falling`, so reuse the cached slopes
      // without re-evaluating the coupling table.
      const fixedSlopes: readonly IFollower.ISlope[] | null = corner
        ? null
        : at.slopes.map(({ leader, falling }): IFollower.ISlope => ({ leader, slope: falling }));
      result.push({
        follower,
        value: at.value,
        part: rig.rig.couplings![index]!.id,
        corner,
        slopes: (step) => {
          if (fixedSlopes !== null) return fixedSlopes;
          const { slopes } = step === null ? at : AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values, step)!;
          return slopes.map(
            ({ leader, falling, growing }): IFollower.ISlope => ({
              leader,
              slope: step !== null && step[leader]! > 0 ? growing : falling,
            }),
          );
        },
      });
    }
  }
  return result;
}
