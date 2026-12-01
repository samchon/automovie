import type { IAutoMovieMotionHumanKickGeometry } from "./IAutoMovieMotionHumanKickGeometry";

/**
 * A kick's offer: the geometry a round-kick redirect continues.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export interface IAutoMovieMotionHumanActionPlanKicked {
  /** The family. */
  family: "kick";

  /** The kick's geometry. */
  source: IAutoMovieMotionHumanKickGeometry.ISource;
}
