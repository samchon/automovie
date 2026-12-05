import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The free hand's grip of the contact at one frame of the held prop.
 */
export interface IHeldWorkPushGrasp {
  /**
   * The contact at a travel, world metres.
   */
  place: (travel: number) => IAutoMovieVector3;

  /**
   * The free wrist at a travel, world metres.
   */
  wrist: (travel: number) => IAutoMovieVector3;

  /**
   * The free hand's attitude, world.
   */
  turn: IAutoMovieQuaternion;
}
