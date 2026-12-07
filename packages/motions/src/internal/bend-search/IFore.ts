import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWall } from "./IWall";

/**
 * A forearm part the twist test reads.
 */
export interface IFore {
  /**
   * Its index in the placement.
   */
  index: number;

  /**
   * Its bounding sphere's centre where it is placed, world metres.
   */
  centre: (part: IAutoMovieMotionHumanColliders.IPlaced) => IAutoMovieVector3;

  /**
   * Its bounding sphere's radius, metres.
   */
  radius: number;

  /**
   * The trunk and leg parts it is read against.
   */
  walls: readonly IWall[];
}
