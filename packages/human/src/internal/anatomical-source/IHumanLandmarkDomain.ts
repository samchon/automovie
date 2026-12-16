import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** A clinical landmark measured relative to the attached segment, in mm. */
export interface IHumanLandmarkDomain {
  readonly type: "landmark";
  readonly local: Readonly<AutoMovieVector3Tuple>;
}
