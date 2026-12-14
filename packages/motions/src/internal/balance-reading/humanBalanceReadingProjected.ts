import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";

/**
 * Project the same mass centre and base on the heading without a hull or heel
 * query.
 * Parameter placed: The placed centre and base.
 * Parameter forward: The heading's world direction.
 * Returns: How far the centre lies ahead of the base's middle, metres.
 */
export function humanBalanceReadingProjected(
  placed: Pick<IHumanBalanceReadingPlaced, "base" | "centre">,
  forward: IAutoMovieVector3,
): number {
  let rear: number = Infinity;
  let front: number = -Infinity;
  for (const p of placed.base) {
    const along: number = AutoMovieCoreVector3.dot(p, forward);
    rear = Math.min(rear, along);
    front = Math.max(front, along);
  }
  return AutoMovieCoreVector3.dot(placed.centre, forward) - (rear + front) / 2;
}
