import type { IAutoMovieVector3, IAutoMoviePhysicalHullFaces } from "@automovie/interface";

export interface IReflectedHullResult {
  points: IAutoMovieVector3[];
  hull?: IAutoMoviePhysicalHullFaces.IHull;
}
