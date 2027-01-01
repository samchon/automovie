import { leadersOf } from "../rig-room/leadersOf";
import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import { listRigFollowers } from "./listRigFollowers";
import { orderFollowers } from "./orderFollowers";

/**
 * Prepare the order in which the couplings of a rig give their values.
 *
 * It depends on which coordinates a pose states and not on their values. The poses of one
 * movement state the same ones, so the order for the last ones asked about is kept.
 */
export function prepareFollowerOrder(
  rig: INumberedRig,
): (
  stated: ReadonlySet<number>,
) => IFollowerOrder {
  if (rig.couplings.length === 0) {
    // No coordinate can become a follower, whatever a pose states.
    const empty: IFollowerOrder = { followers: [], order: [], cyclic: false };
    return () => empty;
  }
  let last: { readonly stated: ReadonlySet<number>; readonly answer: IFollowerOrder } | null = null;
  return (stated) => {
    if (last === null || !isAlike(last.stated, stated))
      last = { stated: new Set(stated), answer: orderCouplings(rig, stated) };
    return last.answer;
  };
}

function isAlike(
  one: ReadonlySet<number>,
  other: ReadonlySet<number>,
): boolean {
  if (one.size !== other.size) return false;
  for (const each of one) if (!other.has(each)) return false;
  return true;
}

function orderCouplings(
  rig: INumberedRig,
  stated: ReadonlySet<number>,
): IFollowerOrder {
  const { links, coordinates, couplings } = rig;
  const followers: readonly number[] = listRigFollowers(rig, stated);
  const led: ReadonlySet<number> = new Set(followers.filter((one) => one >= 0));
  const waits: readonly (ReadonlySet<number> | null)[] = couplings.map(
    (coupling, index) => {
      const follower: number = followers[index]!;
      if (follower < 0) return null;
      const { by, motion, link } = coordinates[follower]!;
      const read: readonly number[] = [
        ...leadersOf(coupling, follower),
        ...(by ? [by.coordinate] : []),
        ...(motion === "twist" ? [links[link]!.first, links[link]!.first + 1] : []),
      ];
      return new Set(read.filter((one) => led.has(one)));
    },
  );
  const reached: Set<number> = new Set(orderFollowers(followers, waits));
  const ordered: number = reached.size;
  waits.forEach((open, index): void => {
    if (open) reached.add(index);
  });
  return { followers, order: [...reached], cyclic: reached.size !== ordered };
}
