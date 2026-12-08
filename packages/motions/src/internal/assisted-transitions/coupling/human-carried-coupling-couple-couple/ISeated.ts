import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IHumanCarriedCouplingSeatSeat,
} from "../../seat/IHumanCarriedCouplingSeatSeat";

/**
 * A seat lock with its palm's place, world metres with the first bearer at
 * the origin.
 */
export interface ISeated extends IHumanCarriedCouplingSeatSeat {
  // On a hand seat, where the palm carries; otherwise the placed region.
  point?: IAutoMovieVector3;
}
