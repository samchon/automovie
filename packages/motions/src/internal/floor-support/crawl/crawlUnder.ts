import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedCrawlUnder } from "./IPreparedCrawlUnder";

/**
 * A palm's floor place under its shoulder: the shoulder's point less its
 * wrist's offset, so the wrist stands under the shoulder.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `under`.
 */
export function crawlUnder(
  prepared: IPreparedCrawlUnder,
): (side: AutoMovieHumanSide) => IAutoMovieVector3 {
  const { local, wrists }: IPreparedCrawlUnder = prepared;
  return (side: AutoMovieHumanSide): IAutoMovieVector3 => {
    const shoulder: IAutoMovieVector3 = local(`${side}UpperArm`);
    return {
      x: shoulder.x - wrists[side].x,
      y: 0,
      z: shoulder.z - wrists[side].z,
    };
  };
}
