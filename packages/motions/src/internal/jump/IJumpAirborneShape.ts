import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IJumpStateState } from "./IJumpStateState";

/**
 * What the airborne shape is drawn from.
 */
export interface IJumpAirborneShape {
  /**
   * The body whose hip height scales the existing free-foot arch.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The foot that pushed off.
   */
  takeoff: AutoMovieHumanSide;

  /**
   * The actual achieved push endpoint; its leg geometry is in the root frame.
   */
  start: IJumpStateState;

  /**
   * The actual achieved touchdown endpoint in the same frame.
   */
  end: IJumpStateState;

  /**
   * The jump's heading, degrees about +Y.
   */
  heading: number;
}
