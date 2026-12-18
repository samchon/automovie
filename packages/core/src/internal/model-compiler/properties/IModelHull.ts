import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A hull's corners and faces. */
export interface IModelHull {
  readonly points: readonly IAutoMovieVector3[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}
