import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A mirrored hull shape's points, with its faces when the source carried them. */
export interface IReflectedHullResult {
  points: IAutoMovieVector3[];
  hull?: IAutoMoviePhysicalHullFaces.IHull;
}
