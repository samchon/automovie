import type { IAutoMovieRigPose, IAutoMovieRigRange } from "@automovie/interface";

import { ballOf } from "../rig-room/ballOf";
import { followerOf } from "../rig-room/followerOf";
import { holdSwing } from "../rig-room/holdSwing";
import { roomOf } from "../rig-room/roomOf";
import type { INumberedRig } from "./INumberedRig";
import { findRigNumber } from "./findRigNumber";
import { giveSumsBack } from "./giveSumsBack";
import { listRigFollowers } from "./listRigFollowers";

/**
 * Give every coordinate of a rig its value in a pose, within what the rig admits.
 *
 * What the pose states is cut at its range, and a swing beyond the border of its ball goes back
 * toward the pole of that border. What follows others takes its value from them. Then the ranges
 * that several coordinates share take back what is too much, and whatever follows one that gave
 * is read once more. Any other coordinate rests.
 *
 * A name that the rig does not have is left out here. `checkRigPose` tells it, and all that was cut.
 */
export function settleRigValues(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values">,
): Float64Array {
  const { coordinates, couplings } = rig;
  const values: Float64Array = Float64Array.from(coordinates, ({ rest }) => rest);
  const stated: Set<number> = new Set();
  for (const { coordinate, value } of pose.values) {
    const number: number = findRigNumber(coordinates, coordinate);
    if (number < 0) continue;
    values[number] = value;
    stated.add(number);
  }
  const followers: readonly number[] = listRigFollowers(rig, stated);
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

  /** A follower can lead the next one, so they are read until none changes. */
  function follow(kept: ReadonlySet<number>): void {
    for (let pass: number = 0; pass <= couplings.length; ++pass) {
      const moved: Set<number> = new Set();
      couplings.forEach((coupling, index): void => {
        const follower: number = followers[index]!;
        if (follower < 0 || kept.has(follower)) return;
        const before: number = values[follower]!;
        values[follower] = followerOf(rig, coupling, follower, values)!.value;
        cut(follower);
        if (values[follower] !== before) moved.add(follower);
      });
      if (moved.size === 0) return;
      hold(moved);
    }
  }
}
