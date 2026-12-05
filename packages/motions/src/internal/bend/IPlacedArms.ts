import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlace } from "./IPlace";

/**
 * Both arms placed at their forward hangs.
 */
export interface IPlacedArms {
  /**
   * Each elbow, world metres.
   */
  elbows: { left: IAutoMovieVector3; right: IAutoMovieVector3 };

  /**
   * Each palm's place on the other upper arm.
   */
  places: { left: IPlace; right: IPlace };
}
