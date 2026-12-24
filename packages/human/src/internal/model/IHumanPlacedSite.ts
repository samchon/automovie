import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One measured site of a body in the world. */
export interface IHumanPlacedSite {
  /** World position in metres. */
  readonly point: IAutoMovieVector3;

  /** Outward unit normal. */
  readonly normal: IAutoMovieVector3;

  /** Site to world, with +Y outward and +Z forward. */
  readonly rotation: IAutoMovieQuaternion;
}
