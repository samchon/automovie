import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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

  /** The displayed entry or fitted sole attitude for a terrain walk. */
  rotation?: IAutoMovieQuaternion;

  /** The fitted terrain position beneath the print, world metres. */
  contact?: IAutoMovieVector3;
}
