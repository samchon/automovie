import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How one posture rests on a level support.
 */
export interface IPrepareHumanFloorRestRest {
  /**
   * The root height that puts the lowest collider at the support's height
   * zero, metres.
   */
  floor: number;

  /**
   * The pivot bone's place relative to the root's horizontal place, at root
   * height zero, world metres; absent when no pivot was named.
   */
  pivot?: IAutoMovieVector3;
}
