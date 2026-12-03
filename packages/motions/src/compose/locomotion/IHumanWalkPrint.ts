import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

/*
 * A foot flat on the ground.
 */
export interface IHumanWalkPrint {
  /*
   * The foot.
   */
  side: AutoMovieHumanSide;

  /*
   * Its ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /*
   * Its heading, degrees about +Y.
   */
  yaw: number;
}
