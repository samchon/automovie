import { changingTie } from "../rig-room/changingTie";
import { followersOf } from "../rig-room/followersOf";
import type { INumberedRig } from "./INumberedRig";

/**
 * Choose for each coupling which coordinate takes its value from the others, -1 for none.
 *
 * It is the first one that moves a link, is open and follows no coupling before. What a pose
 * states is not open, and a channel gives and never takes in a sum.
 *
 * @param stated Coordinate indices supplied directly by a pose. An empty set leaves all open.
 * @returns One coordinate index per coupling in declaration order, or -1 when none is open.
 */
export function listRigFollowers(
  { coordinates, couplings }: INumberedRig,
  stated: ReadonlySet<number>,
): readonly number[] {
  const taken: Set<number> = new Set(stated);
  return couplings.map((coupling): number => {
    if (changingTie(coupling) !== null) return -1;
    const follower: number = followersOf(coupling).find(
      (one) =>
        !taken.has(one) && (coupling.type !== "sum" || coordinates[one]!.link >= 0),
    ) ?? -1;
    if (follower >= 0) taken.add(follower);
    return follower;
  });
}
