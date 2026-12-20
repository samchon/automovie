import type { INeighbors } from "./INeighbors";
import type { IPosition } from "./IPosition";

export function neighbors(
  positions: readonly IPosition[],
  id: number,
  front: number,
): INeighbors {
  let leader: IPosition | undefined;
  let follower: IPosition | undefined;
  for (const position of positions) {
    if (position.id === id) continue;
    if (position.front >= front) {
      if (leader === undefined || position.rear < leader.rear)
        leader = position;
    } else if (follower === undefined || position.front > follower.front)
      follower = position;
  }
  return { leader, follower };
}
