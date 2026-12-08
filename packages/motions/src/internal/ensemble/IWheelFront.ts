import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import type { IWalk as IHumanManoeuvreWalk } from "../locomotion/human-manoeuvre/IWalk";

/**
 * A walk with the slot's local place it starts from.
 */
export interface IWheelFront {
  walk: IHumanManoeuvreWalk;
  place: IAutoMovieMotionHumanFormation.ILocal;
}
