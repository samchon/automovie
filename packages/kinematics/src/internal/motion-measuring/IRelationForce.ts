import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** What a relation passes from its first frame to its second one at one second. */
export interface IRelationForce {
  readonly relation: IAutoMovieStagedRelation;

  /** Its frames as links carry them. */
  readonly a: IAutoMovieResolvedFrameFixed;
  readonly b: IAutoMovieResolvedFrameFixed;

  /** Where the second frame is in the world. */
  readonly place: IAutoMovieVector3;

  /**
   * Work out the force on the second frame in world axes, where it acts, and its moment about that
   * place. It gives `null` where the contacts do not tell it.
   */
  readonly pass: () => AutoMovieKinematicsMassSupport.ILoad | null;
}
