import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { WORLD } from "../frame-moving/WORLD";
import type { IPasses } from "../leg-solving/IPasses";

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
  { boundReach, prepareClearance }: Pick<IPasses, "boundReach" | "prepareClearance">,
  rig: IAutoMovieResolvedRig,
  from: number = 0,
  links: Iterable<number> = rig.links.keys(),
): number {
  // Whoever asks distances of a broken solid tells it. What can be read of it counts here.
  const { balls } = prepareClearance("reach", { rigs: [rig] }).value!.bodies;
  const values: Float64Array = Float64Array.from(rig.coordinates, ({ rest }) => rest);
  let greatest: number = 0;
  for (const link of links) {
    const bound: IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> = boundReach(
      {
        rig,
        from: { link: from, transform: WORLD.at },
        to: { link, transform: WORLD.at },
        free: null,
        values,
      },
    );
    if (!bound.success) return Infinity;
    const [x, y, z, radius] = balls.subarray(
      4 * link,
      4 * link + 4,
    ) as unknown as readonly [number, number, number, number];
    greatest =
      Math.max(greatest, bound.value.most + Math.sqrt(x * x + y * y + z * z) + radius);
  }
  return greatest;
}
