import type { IAutoMovieMotionHumanTiming } from "@automovie/interface";

/**
 * The weight shift onto the stance foot before a recovery step lifts off
 * (Cyr, Moglo and Smeesters 2005: 138 ms).
 */
export const STAGGER_TRANSFER: IAutoMovieMotionHumanTiming.Span = {
  seconds: 0.138,
  source: "Cyr, Moglo and Smeesters 2005, ISB XXth Congress 401",
};
