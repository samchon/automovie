import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { originReach } from "./originReach";

/**
 * How far from the origin of one link of a body others can have a solid in any pose, metres.
 *
 * Every link counts with the ball around its solids at the greatest distance that the joints
 * allow. It is infinite where a solid has no end, or where nothing bounds a joint.
 *
 * @param from Number of the link that is held, the root unless another one is named.
 * @param links Numbers of the links that count, all unless some are named.
 */
export function reachOf(
  passes: Pick<IPasses, "boundReach" | "prepareClearance">,
  rig: IAutoMovieResolvedRig,
  from: number = 0,
  links: Iterable<number> = rig.links.keys(),
): number {
  // Whoever asks distances of a broken solid tells it. What can be read of it counts here.
  const { balls } = passes.prepareClearance("reach", { rigs: [rig] }).value!.bodies;
  const farOf: ReturnType<typeof originReach> = originReach(passes, rig, from);
  let greatest: number = 0;
  for (const link of links) {
    const most: number = farOf(link);
    if (most === Infinity) return Infinity;
    const [x, y, z, radius] = balls.subarray(
      4 * link,
      4 * link + 4,
    ) as unknown as readonly [number, number, number, number];
    greatest =
      Math.max(greatest, most + Math.sqrt(x * x + y * y + z * z) + radius);
  }
  // Every term is a length. Two sums over the squares, the root and two sums over the lengths lose at most
  // 4.5 units of roundoff of the whole, and this product one more. Eight units stay above that.
  return greatest * (1 + 4 * Number.EPSILON);
}
