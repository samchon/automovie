import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWrench } from "./IWrench";

/** What a relation passes from its first frame to its second one at one second. */
export interface IRelationForce {
  readonly relation: IAutoMovieStagedRelation;

  /** Its frames as links carry them. */
  readonly a: IAutoMovieResolvedFrameFixed;
  readonly b: IAutoMovieResolvedFrameFixed;

  /** Where it acts in the world. */
  readonly point: IAutoMovieVector3;

  /** Force and moment on the second frame about `point`, or `null` when the motion does not state them. */
  readonly passed: IWrench | null;
}
