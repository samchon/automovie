import type { IAutoMovieMotionHumanKickGeometry } from "./IAutoMovieMotionHumanKickGeometry";

/** A kick's offer: the geometry a round-kick redirect continues. */
export interface IAutoMovieMotionHumanActionPlanKicked {
  /** The family. */
  family: "kick";

  /** The kick's geometry. */
  source: IAutoMovieMotionHumanKickGeometry.ISource;
}
