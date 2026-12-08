import type { AutoMovieHumanSide } from "@automovie/interface";

import type {
  IProps as ISitHandMeetProps,
} from "../../seated-placement/sit-hand-meet/IProps";

/**
 * The lower-body trajectory admits a set of independent unbraced hands.
 */
export interface ILowering extends Omit<ISitHandMeetProps, "side"> {
  /**
   * No single side is being read over an unrestricted posture.
   */
  side?: never;

  /**
   * The hands with no armrest, each read once.
   */
  sides: readonly AutoMovieHumanSide[];
}
