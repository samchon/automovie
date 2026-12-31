import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** A force that contacts have to give, in axes whose y the force does not point against. */
export interface IBearingQuestion {
  /** What can give it. */
  readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];

  /** Newtons, with a part along y above 0. */
  readonly force: IAutoMovieVector3;

  /** Newton metres about the line of the force. */
  readonly twist: number;

  /** Height of the level plane on which the place of the line is told, metres. */
  readonly height: number;

  /** Distance below which two places are one, metres. */
  readonly near: number;

  /** Requested absolute error of a projected support location, metres. */
  readonly tolerance?: number;
}
