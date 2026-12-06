import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";

/**
 * Reads influencing signed gaps from the current body frames.
 */
export type HumanFitExteriorReader = (
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IHumanFitExteriorPair[];
