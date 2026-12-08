import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  IHumanCarriedCouplingSeatSeat,
} from "../../seat/IHumanCarriedCouplingSeatSeat";

/**
 * A hand seat's lock with its palm's place.
 */
export interface IPalmSeat extends IHumanCarriedCouplingSeatSeat {
  point: IAutoMovieVector3;
}
