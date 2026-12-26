import type {
  IAutoMovieOrientedPlane,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The section of a sweep at one share of its spine. */
export interface ISweepPlace {
  readonly frame: IAutoMovieOrientedPlane;

  /** Outer boundary first and then the holes, in metres of the section plane. */
  readonly loops: readonly (readonly IAutoMovieVector2[])[];

  /** Where a point of the section plane lies on the form. */
  lift(point: IAutoMovieVector2): IAutoMovieVector3;
}
