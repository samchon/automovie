import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { GripPoint } from "./GripPoint";

/**
 * Find a partner's grip at a whole or fractional phase index.
 */
export type GripReader = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => (phase: number) => GripPoint;
