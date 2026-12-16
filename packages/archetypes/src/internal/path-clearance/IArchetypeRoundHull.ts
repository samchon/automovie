import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A private point seed and one part's independently owned support planes. */
export interface IArchetypeRoundHull {
  readonly points: IAutoMovieVector3[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}
