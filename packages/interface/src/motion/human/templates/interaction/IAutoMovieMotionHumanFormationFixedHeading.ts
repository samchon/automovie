/** The frame holds a fixed heading. */
export interface IAutoMovieMotionHumanFormationFixedHeading {
  /** Discriminator: a fixed heading. */
  type: "fixed";

  /** The fixed heading, degrees. */
  heading: number;
}
