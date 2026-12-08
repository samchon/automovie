import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An ankle track that the root has to reach.
 */
export interface IFoot {
  side: AutoMovieHumanSide;

  /** The nominal ankle drives horizontal travel and the ranged ankle sets height. */
  nominal: (t: number) => IAutoMovieVector3;
  ankle: (t: number) => IAutoMovieVector3;

  /** The foot's nominal rotation, and the swing window that frees it. */
  rotation: (t: number) => IAutoMovieQuaternion;
  unloaded: (t: number) => boolean;

  /** Its ankle as the action is entered. */
  entered: IAutoMovieVector3;
}
