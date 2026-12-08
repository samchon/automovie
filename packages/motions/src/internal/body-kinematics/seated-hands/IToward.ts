import type { AutoMovieHumanSide } from "@automovie/interface";

import { prepareClearThigh } from "../../seated-placement/seated-hands-thighs/prepareClearThigh";

/**
 * One hand moved toward its thigh: its side, its hand's bone and the clearance
 * of its thigh.
 */
export interface IToward {
  side: AutoMovieHumanSide;
  hand: number;
  clear: ReturnType<typeof prepareClearThigh>;
}
