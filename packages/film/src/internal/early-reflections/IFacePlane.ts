import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The plane of a flat outline. */
export interface IFacePlane {
  /** Unit normal, toward the side from which the outline runs against the clock. */
  readonly normal: IAutoMovieVector3;

  /** Metres from the plane, positive on the side of the normal. */
  depth(point: IAutoMovieVector3): number;

  /** The place of a point on the plane, with one axis of the world left out. */
  flatten(point: IAutoMovieVector3): IAutoMovieVector2;
}
