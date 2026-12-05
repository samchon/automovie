import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";

/** One placement of a body and its bounds. */
export type EnteringFrame = (
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
) => IAutoMovieMotionHumanAuditTangleMarginEnteringFrame;
