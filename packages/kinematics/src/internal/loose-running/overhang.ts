import type { IAutoMovieMotionInterval } from "@automovie/interface";
import type { AutoMoviePhysicsLooseGrouping } from "@automovie/physics";

import { roundOutward } from "../edge-passing/roundOutward";

/**
 * Greatest length by which something stood out of the boxes of what holds it, metres, rounded up.
 *
 * It is 0 where it never left them. A stretch in which one of both is nowhere says nothing.
 *
 * @param own Where it was.
 * @param holder Where its holder was.
 * @param during The seconds that count.
 */
export function overhang(
  own: AutoMoviePhysicsLooseGrouping.IBoxes,
  holder: AutoMoviePhysicsLooseGrouping.IBoxes,
  { start, end }: IAutoMovieMotionInterval,
): number {
  let greatest: number = 0;
  let at: number = 0;
  let beside: number = 0;
  for (let second: number = start;;) {
    while (at < own.times.length - 2 && own.times[at + 1]! <= second) ++at;
    while (beside < holder.times.length - 2 && holder.times[beside + 1]! <= second) ++beside;
    if (own.boxes[6 * at]! <= own.boxes[6 * at + 3]! && holder.boxes[6 * beside]! <= holder.boxes[6 * beside + 3]!)
      for (let axis: number = 0; axis < 3; ++axis) {
        const [least, most]: readonly [number, number] = [own.boxes[6 * at + axis]!, own.boxes[6 * at + 3 + axis]!];
        const [from, to]: readonly [number, number] = [
          holder.boxes[6 * beside + axis]!,
          holder.boxes[6 * beside + 3 + axis]!,
        ];
        // Compared first, because two open sides have no difference.
        if (least < from) greatest = Math.max(greatest, roundOutward(from - least, true));
        if (to < most) greatest = Math.max(greatest, roundOutward(most - to, true));
      }
    const next: number = Math.min(
      own.times[at + 1]! > second ? own.times[at + 1]! : Infinity,
      holder.times[beside + 1]! > second ? holder.times[beside + 1]! : Infinity,
    );
    if (next >= end) return greatest;
    second = next;
  }
}
