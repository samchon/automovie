/** The frame heads along the path. */
export interface IAutoMovieMotionHumanFormationAlongHeading {
  /** Discriminator: along the path. */
  type: "along";

  /** Absent from a heading along the path. */
  heading?: never;
}
