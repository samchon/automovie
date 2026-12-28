import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One measured site of a body in the world. */
export interface IHumanPlacedSite {
  /** Zero-based request index, including any earlier sites that could not be measured or placed. */
  readonly index: number;

  /** World position in metres. */
  readonly point: IAutoMovieVector3;

  /** Outward unit normal. */
  readonly normal: IAutoMovieVector3;

  /** Site to world, with +Y outward and +Z forward. */
  readonly rotation: IAutoMovieQuaternion;
}
