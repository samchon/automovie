import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import type { RigCoupling } from "./RigCoupling";
import { followLaw } from "./followLaw";
import { followersOf } from "./followersOf";
import { leadersOf } from "./leadersOf";
import { sumOf } from "./sumOf";

/**
 * The value that a coupling gives to one of its followers, with its slope by each leader.
 *
 * The slopes are the derivatives of the value itself. The range of the follower is not read, so
 * the value can lie beyond it. The leader then has no room for it, which is what the caller finds.
 *
 * @param follower One of `followersOf`.
 * @param values The value of each coordinate of the rig. That of the follower is not read.
 * @param step Change of all coordinates that the caller wants to take. It counts alone where a
 *   ball stands in the direction from which its swing is read, because no slope exists there
 *   without a direction.
 * @returns `null` when the coupling gives this coordinate no value.
 */
export function followerOf(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  coupling: RigCoupling,
  follower: number,
  values: ArrayLike<number>,
  step: ArrayLike<number> | null = null,
): IRigFollow | null {
  if (!followersOf(coupling).includes(follower)) return null;
  if (
    coupling.type === "table" ||
    coupling.type === "rod" ||
    coupling.type === "swing"
  )
    return followLaw(rig, coupling, values, step);
  if (coupling.type !== "sum") return null;
  const { coordinates, factors, most } = coupling;
  const ownSlot: number = coordinates.indexOf(follower);
  const own: number = factors[ownSlot]!;
  const rest: IRigFollow = sumOf(coupling, values, ownSlot);
  const leaders: readonly number[] = leadersOf(coupling, follower);
  const slopes: IRigFollow.ISlope[] = new Array<IRigFollow.ISlope>(
    leaders.length,
  );
  for (let i: number = 0; i < leaders.length; ++i) {
    const leader: number = leaders[i]!;
    for (let j: number = 0; j < rest.slopes.length; ++j) {
      const slope: IRigFollow.ISlope = rest.slopes[j]!;
      if (slope.leader === leader) {
        slopes[i] = {
          leader,
          falling: -slope.falling / own,
          growing: -slope.growing / own,
        };
        break;
      }
    }
  }
  return {
    value: (most - rest.value) / own,
    slopes,
  };
}
