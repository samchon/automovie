import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { ballOf } from "../rig-room/ballOf";
import { followerOf } from "../rig-room/followerOf";
import { holdSwing } from "../rig-room/holdSwing";
import { roomOf } from "../rig-room/roomOf";
import type { IFollowerOrder } from "./IFollowerOrder";
import type { INumberedRig } from "./INumberedRig";
import { giveSumsBack } from "./giveSumsBack";
import { prepareFollowerOrder } from "./prepareFollowerOrder";
import { prepareRigNumbers } from "./prepareRigNumbers";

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
 * @param orderOf The order in which its couplings give their values, handed on alike.
 */
export function settleRigValues(
  rig: INumberedRig,
  pose: Pick<IAutoMovieRigPose, "values">,
  numberOf: (name: IAutoMovieRigCoordinate) => number = prepareRigNumbers(
    rig.coordinates,
  ),
  orderOf: (stated: ReadonlySet<number>) => IFollowerOrder = prepareFollowerOrder(
    rig,
  ),
  record?: (number: number, index: number) => void,
): Float64Array {
  const { coordinates, couplings } = rig;
  const values: Float64Array = Float64Array.from(
    coordinates,
    ({ rest }) => rest,
  );
  const stated: Set<number> = new Set();
  let requestedTwists: Map<number, number> | undefined;
  let index = 0;
  for (const { coordinate, value } of pose.values) {
    const number: number = numberOf(coordinate);
    record?.(number, index++);
    if (number < 0) continue;
    values[number] = value;
    if (coordinates[number]?.motion === "twist")
      (requestedTwists ??= new Map()).set(number, value);
    stated.add(number);
  }
  const { followers, order, cyclic }: IFollowerOrder = orderOf(stated);
  // The range of one can depend on another one, whose own range depends on a third one.
  for (let pass: number = 0; pass <= stated.size; ++pass) {
    let changed: boolean = false;
    for (const number of stated) changed = cut(number) || changed;
    if (!changed) break;
  }
  if (stated.size > 0) hold(stated);
  if (order.length > 0) follow(null);
  if (couplings.length === 0) return values;
  // Shared ranges may deliberately give back some of a requested twist.
  requestedTwists = undefined;
  const gave: ReadonlySet<number> = giveSumsBack(rig, values);
  if (gave.size > 0) {
    hold(gave);
    if (order.length > 0) follow(gave);
  }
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
      const bounds = {
        x: roomOf(rig, x, values),
        y: roomOf(rig, x + 1, values),
      };
      const ball = ballOf(rig, x);
      values.set(holdSwing(ball, bounds, values[x]!, values[x + 1]!), x);
      // The feasible twist belongs to the projected swing, including follower swings.
      if (ball.twistBySwing?.length && coordinates[x + 2]?.motion === "twist") {
        // Projection may also widen the range. A provisional cut must not
        // discard a requested twist admitted at the final swing.
        values[x + 2] = requestedTwists?.get(x + 2) ?? values[x + 2]!;
        cut(x + 2);
      }
    });
  }

  /**
   * In their order the first pass gives every follower its value. Only where a ball takes some of
   * it back, or couplings read each other, does a later one change anything.
   */
  function follow(kept: ReadonlySet<number> | null): void {
    for (let pass: number = 0; pass <= couplings.length; ++pass) {
      let changed: boolean = false;
      let swings: Set<number> | undefined;
      for (const index of order) {
        const follower: number = followers[index]!;
        if (kept?.has(follower)) continue;
        const before: number = values[follower]!;
        values[follower] =
          followerOf(rig, couplings[index]!, follower, values)!.value;
        cut(follower);
        if (values[follower] === before) continue;
        changed = true;
        const { motion } = coordinates[follower]!;
        if (motion === "swing-x" || motion === "swing-y")
          (swings ??= new Set()).add(follower);
      }
      if (!changed) return;
      // An ordered pass already propagated every change except a joint swing
      // brought back after its two coordinates were read, or a cyclic dependency.
      if (swings) hold(swings);
      else if (!cyclic) return;
    }
  }
}
