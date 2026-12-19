import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/** A crossing that bears on one palm and the opposite foot on a raised top. */
export interface IAutoMovieMotionHumanCrossingVault {
  /** Discriminant: a hand-supported crossing. */
  kind: "vault";

  /** The raised obstacle's top surface. */
  over: IAutoMovieMotionHumanCrossing.ISurface;

  /**
   * Bearing hand; the opposite foot steps onto the top. The hand across from
   * the performer's dominant one when absent.
   */
  hand?: AutoMovieHumanSide;
}
