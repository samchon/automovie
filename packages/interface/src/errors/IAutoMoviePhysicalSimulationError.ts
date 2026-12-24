import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/**
 * An authored simulation or a measured trajectory missed a physical premise.
 *
 * @todo Waits for the engine to report a failed constraint with its frames,
 *   interval, value and bound. Then that finding replaces the human law here.
 */
export type IAutoMoviePhysicalSimulationError = IAutoMovieErrorBase<
  "physical-simulation",
  | "budget"
  | "settings"
  | "body"
  | "target"
  | "relationship"
  | "floor-domain"
  | "return-anchor"
  | "return-angle"
  | "return-floor"
  | "return-contact"
>;
