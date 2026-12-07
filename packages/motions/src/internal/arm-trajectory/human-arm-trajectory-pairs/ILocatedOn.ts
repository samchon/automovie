import type { IAutoMovieVector3 } from "@automovie/interface";

import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

/**
 * The record of `ILocatedOn`'s site.
 */
export type ILocatedOn = {
  /**
   * Index of the arm carrying the site at this waypoint.
   */
  arm: number;

  /**
   * Its rigid segment carrying the site.
   */
  owner: HumanArmSegment;

  /**
   * That segment's actual world origin, metres.
   */
  origin: IAutoMovieVector3;
};
