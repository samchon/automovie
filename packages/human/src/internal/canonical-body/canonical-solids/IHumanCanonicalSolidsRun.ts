import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The points of a ring run and its hull when the surface test built it.
 */
export interface IHumanCanonicalSolidsRun {
  points: IAutoMovieVector3[];
  hull?: IAutoMoviePhysicalHullFaces.IHull;
}
