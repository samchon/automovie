import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";

/**
 * Project a ring to plan and wind it positive (outer) or negative (hole,
 * flight or obstacle) by its own shoelace sign, so the free side is on the
 * left.
 */
export function wound(
  ring: readonly IAutoMovieVector3[],
  positive: boolean,
): IAutoMovieVector3[] {
  const plan: IAutoMovieVector3[] = ring.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x,
      y: 0,
      z: point.z,
    }),
  );
  return AutoMovieEngineSpace.footprintRing(plan).doubleArea > 0 === positive
    ? plan
    : plan.reverse();
}
