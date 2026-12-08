import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHumanLimbBeneath } from "../reach-placement/IHumanLimbBeneath";

/**
 * A hand giving: its side and the goal a part beneath holds for it.
 */
export interface IHeld {
  side: AutoMovieHumanSide;
  beneath: IHumanLimbBeneath;
}
