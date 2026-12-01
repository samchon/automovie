import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBalanceReadingPlaced } from "./IHumanBalanceReadingPlaced";
import { humanBalanceReadingHeading } from "./humanBalanceReadingHeading";

/*
 * Project the same mass centre and base on the heading without a hull or heel
 * query.
 * Parameter placed: The placed centre and base.
 * Parameter yaw: The heading, as the posture's yaw.
 * Returns: How far the centre lies ahead of the base's middle, metres.
 */
export function humanBalanceReadingProjected(placed: IHumanBalanceReadingPlaced, yaw: number): number {
  const forward: IAutoMovieVector3 = humanBalanceReadingHeading(yaw);
  let rear: number = Infinity;
  let front: number = -Infinity;
  for (const p of placed.base) {
    const along: number = AutoMovieEngineVector3.dot(p, forward);
    rear = Math.min(rear, along);
    front = Math.max(front, along);
  }
  return AutoMovieEngineVector3.dot(placed.centre, forward) - (rear + front) / 2;
}
