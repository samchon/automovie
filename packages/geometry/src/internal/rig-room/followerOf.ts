import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigFollow } from "./IRigFollow";
import type { IRigRow } from "./IRigRow";
import type { RigCoupling } from "./RigCoupling";
import { followRod } from "./followRod";
import { followSwing } from "./followSwing";
import { followersOf } from "./followersOf";
import { readRigRow } from "./readRigRow";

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
  rig: IAutoMovieResolvedRig,
  coupling: RigCoupling,
  follower: number,
  values: ArrayLike<number>,
  step: ArrayLike<number> | null = null,
): IRigFollow | null {
  if (!followersOf(coupling).includes(follower)) return null;
  if (coupling.type === "table") {
    const { value, falling, growing }: IRigRow = readRigRow(
      coupling.rows,
      2,
      values[coupling.leader]!,
      1,
    );
    return { value, slopes: [{ leader: coupling.leader, falling, growing }] };
  }
  if (coupling.type === "rod")
    return followRod(coupling, values[coupling.leader]!);
  if (coupling.type === "swing") {
    const { ball } = coupling;
    return followSwing(
      rig,
      coupling,
      values[ball]!,
      values[ball + 1]!,
      step === null ? [0, 0] : [step[ball]!, step[ball + 1]!],
    );
  }
  if (coupling.type !== "sum") return null;
  const { coordinates, factors, most } = coupling;
  const own: number = factors[coordinates.indexOf(follower)]!;
  let value: number = most / own;
  const slopes: IRigFollow.ISlope[] = [];
  for (const [term, leader] of coordinates.entries()) {
    if (leader === follower) continue;
    const slope: number = -factors[term]! / own;
    value += slope * values[leader]!;
    slopes.push({ leader, falling: slope, growing: slope });
  }
  return { value, slopes };
}
