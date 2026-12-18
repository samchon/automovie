import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Where one blade stands and how it differs from the declared one. */
export interface IModelBladeStance {
  /** Its base, metres. */
  readonly position: IAutoMovieVector3;

  /** Turns `+Y` to its midrib at the base and `+Z` to its upper face. */
  readonly rotation: IAutoMovieQuaternion;

  /** Factor on its length and width. */
  readonly size: number;

  /** Its `bend`, degrees. */
  readonly bend: number;
}
