import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Capsule geometry expressed relative to the displayed root position. */
export interface IClothCapsuleAttitude {
  readonly rotation: IAutoMovieQuaternion;
  /** Root displacement that keeps its pivot on the translating center of mass. */
  readonly offset?: IAutoMovieVector3;
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly distance: (point: IAutoMovieVector3) => number;
}
