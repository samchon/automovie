import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareKneelFoot } from "../prepareKneelFoot";

/**
 * Body-derived geometry prepared for one kneeling interval.
 */
export interface IPhase {
  /**
   * Each foot's unchanged pivot/arc owner.
   */
  feet: Record<AutoMovieHumanSide, ReturnType<typeof prepareKneelFoot>>;

  /**
   * The fixed line or seated-back arc, absent while the dynamic balance trajectory
   * owns the root.
   */
  root?: (ratio: number) => IAutoMovieVector3;
}
