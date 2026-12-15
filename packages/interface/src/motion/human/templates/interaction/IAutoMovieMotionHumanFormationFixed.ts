import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** A frame that stands still. */
export interface IAutoMovieMotionHumanFormationFixed {
  /** The discriminator. */
  kind: "fixed";

  /** Its origin, world metres. */
  at: IAutoMovieVector3;

  /** Its heading, degrees. */
  heading: number;
}
