import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { GroundClearance } from "./GroundClearance";

/**
 * Borrowed geometry readers for one unchanged displayed body evaluation.
 */
export interface IReading {
  /**
   * The original bearing base; sides keep their given order and default to
   * both.
   */
  base(
    sides?: readonly AutoMovieHumanSide[],
    clearance?: GroundClearance,
  ): IAutoMovieVector3[];
  /**
   * A side's placed sockets, heel first.
   */
  sockets(
    side: AutoMovieHumanSide,
  ): readonly IAutoMovieMotionHumanFoot.ISocket[];
}
