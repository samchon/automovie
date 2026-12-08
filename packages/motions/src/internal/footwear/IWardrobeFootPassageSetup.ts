import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IWardrobeFootPassage } from "./IWardrobeFootPassage";
import type { IWardrobeFootPresentation } from "./IWardrobeFootPresentation";

/**
 * The passage setup every presentation shares, and the passage of each
 * presentation.
 */
export interface IWardrobeFootPassageSetup {
  /** The displayed working foot's frame before the exchange. */
  entryFoot: IAutoMovieRigidTransform;

  /**
   * Plan the passage of one presentation, its heel turned by `yaw` degrees
   * about the heel seat.
   */
  at(presentation: IWardrobeFootPresentation, yaw?: number): IWardrobeFootPassage;
}
