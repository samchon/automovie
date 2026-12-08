import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IHumanColliderBoundResult {
  /**
   * Shape-local sphere centre, metres; borrowed for a hull and otherwise fresh.
   */
  centre: IAutoMovieVector3;
  /**
   * Containing radius, metres.
   */
  radius: number;
}
