import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { ballOf } from "../rig-room/ballOf";
import { followerOf } from "../rig-room/followerOf";
import { holdSwing } from "../rig-room/holdSwing";
import { leadersOf } from "../rig-room/leadersOf";
import { roomOf } from "../rig-room/roomOf";
import type { INumberedRig } from "./INumberedRig";
import { giveSumsBack } from "./giveSumsBack";
import { listRigFollowers } from "./listRigFollowers";
import { orderFollowers } from "./orderFollowers";
import { prepareRigNumbers } from "./prepareRigNumbers";

interface IFollowerOrder {
  readonly order: readonly number[];
  readonly cyclic: boolean;
}

/**
 * Give every coordinate of a rig its value in a pose, within what the rig admits.
 *
 * What the pose states is cut at its range, and a swing beyond the border of its ball goes back
 * toward the pole of that border. What follows others takes its value from them. Then the ranges
 * that several coordinates share take back what is too much, and whatever follows one that gave
 * is read once more. Any other coordinate rests.
 *
 * A name that the rig does not have is left out here. `checkRigPose` tells it, and all that was cut.
 *
 * @param numberOf The reader of the names of this rig. Whoever settles many poses hands it on.
 */
export function settleRigValues(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values">,
  numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(rig.coordinates),
): Float64Array {
  const { links, coordinates, couplings } = rig;
  const values: Float64Array = Float64Array.from(coordinates, ({ rest }) => rest);
  const stated: Set<number> = new Set();
  for (const { coordinate, value } of pose.values) {
    const number: number = numberOf(coordinate);
    if (number < 0) continue;
    values[number] = value;
    stated.add(number);
  }
  const followers: readonly number[] = listRigFollowers(rig, stated);
  const { order, cyclic } = orderCouplings();
  // The range of one can depend on another one, whose own range depends on a third one.
  for (let pass: number = 0; pass <= stated.size; ++pass) {
    let changed: boolean = false;
    for (const number of stated) changed = cut(number) || changed;
    if (!changed) break;
  }
  hold(stated);
  follow(new Set());
  const gave: ReadonlySet<number> = giveSumsBack(rig, values);
  if (gave.size > 0) follow(gave);
  return values;

  function cut(number: number): boolean {
    const { least, most }: IAutoMovieRigRange = roomOf(rig, number, values);
    const next: number = Math.min(most, Math.max(least, values[number]!));
    if (next === values[number]) return false;
    values[number] = next;
    return true;
  }

  /** Bring the swings of the balls that were moved back within their borders. */
  function hold(moved: ReadonlySet<number>): void {
    coordinates.forEach(({ motion }, x): void => {
      if (motion !== "swing-x" || (!moved.has(x) && !moved.has(x + 1))) return;
      const bounds = { x: roomOf(rig, x, values), y: roomOf(rig, x + 1, values) };
      values.set(holdSwing(ballOf(rig, x), bounds, values[x]!, values[x + 1]!), x);
    });
  }

  /**
   * The couplings that give a value, each behind those that give what it or the range of its
   * follower reads. Those that read each other in a ring come last, as they are stated.
   */
  function orderCouplings(): IFollowerOrder {
    const led: ReadonlySet<number> = new Set(followers.filter((one) => one >= 0));
    const waits: readonly (ReadonlySet<number> | null)[] = couplings.map((coupling, index) => {
      const follower: number = followers[index]!;
      if (follower < 0) return null;
      const { by, motion, link } = coordinates[follower]!;
      const read: readonly number[] = [
        ...leadersOf(coupling, follower),
        ...(by ? [by.coordinate] : []),
        ...(motion === "twist" ? [links[link]!.first, links[link]!.first + 1] : []),
      ];
      return new Set(read.filter((one) => led.has(one)));
    });
    const reached: Set<number> = new Set(orderFollowers(followers, waits));
    const ordered: number = reached.size;
    waits.forEach((open, index): void => {
      if (open) reached.add(index);
    });
    return { order: [...reached], cyclic: reached.size !== ordered };
  }

  /**
   * In their order the first pass gives every follower its value. Only where a ball takes some of
   * it back, or couplings read each other, does a later one change anything.
   */
  function follow(kept: ReadonlySet<number>): void {
    for (let pass: number = 0; pass <= couplings.length; ++pass) {
      let changed: boolean = false;
      const swings: Set<number> = new Set();
      for (const index of order) {
        const follower: number = followers[index]!;
        if (kept.has(follower)) continue;
        const before: number = values[follower]!;
        values[follower] = followerOf(rig, couplings[index]!, follower, values)!.value;
        cut(follower);
        if (values[follower] === before) continue;
        changed = true;
        const { motion } = coordinates[follower]!;
        if (motion === "swing-x" || motion === "swing-y") swings.add(follower);
      }
      if (!changed) return;
      // An ordered pass already propagated every change except a joint swing
      // brought back after its two coordinates were read, or a cyclic dependency.
      if (swings.size > 0) hold(swings);
      else if (!cyclic) return;
    }
  }
}
