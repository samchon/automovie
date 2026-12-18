import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * The tangle model before it is built: no segment. No solve before the model's
 * own reads a body's tangle model (`AutoMovieMotionHumanAuditTangleModel`).
 */
export const UNTANGLED: IAutoMovieMotionHumanBody["tangle"] = {
  parts: [],
  related: [],
  arms: { left: [], right: [] },
  rest: [],
  stance: [],
  baseline: [],
};
