import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFront } from "./IFront";
import type { IPreparedHeightResult } from "./IPreparedHeightResult";
import type { IPreparedPoseResult } from "./IPreparedPoseResult";

/**
 * Prepared geometric operations read by the existing planar heading
 * integrator.
 */
export interface IPrepared<Id extends string> {
  /*
   * Front steering, or null for one planar link.
   */
  front: IFront<Id> | null;
  /*
   * Rear-to-front longitudinal separation, metres; zero for one link.
   */
  body: number;
  /*
   * Horizontal reach and model-X pitch at a world hitch/ground height.
   */
  height: (hitch: number, ground: number) => IPreparedHeightResult;
  /*
   * The ground datum under the axle for a hitch and a heading: the trajectory
   * datum without declared terrain, else the height that puts the wheel on
   * the authored plane under the axle.
   */
  ground: (hitch: IAutoMovieVector3, theta: number, datum: number) => number;
  /*
   * Place the supported vehicle and return front/drawbar travels.
   */
  pose: (
    hitch: IAutoMovieVector3,
    ground: number,
    theta: number,
    phi: number,
  ) => IPreparedPoseResult<Id>;
}
