import type {
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionLattice,
  IAutoMovieSoftBodyBoundarySample as Boundary,
} from "@automovie/interface";

export interface IReplayInput {
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice;
  boundaries: Boundary[];
}
