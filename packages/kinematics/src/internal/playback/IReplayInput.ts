import type {
  IAutoMovieMotionIndexedCloth,
  IAutoMovieMotionLattice,
  IAutoMovieSoftBodyBoundarySample as Boundary,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

export interface IReplayInput {
  domain: IAutoMovieMotionIndexedCloth | IAutoMovieMotionLattice;
  boundaries: Boundary[];
  /** The fitted garment and its moving body, for a layer of a dressing. */
  worn?: Garment.IWorn;
  /** The next garment inward of the same dressing, which bears this one. */
  under?: IReplayInput;
}
