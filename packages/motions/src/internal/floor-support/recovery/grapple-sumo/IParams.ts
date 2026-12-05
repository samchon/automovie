import type { IAutoMovieMotionHumanGrapple } from "@automovie/interface";

import type { Kind as GrappleSumoKind } from "./Kind";

/**
 * A role's parameters in a sumo scene.
 */
export interface IParams extends IAutoMovieMotionHumanGrapple.IParams {
  /**
   * The sumo scene.
   */
  kind: GrappleSumoKind;
}
