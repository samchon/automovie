/**
 * Equal turns about the `+Y` of the repeat's frame with an equal rise along it:
 * the branches up a trunk, the steps of a spiral stair.
 *
 * The first copy's frame is the repeat's own. The parts' own anchors give their
 * distance from the axis.
 *
 * Follows `replicate` of MuJoCo's XML reference with its `euler` and `offset`
 * about and along one axis.
 */
export interface IAutoMovieModelCourseHelix {
  /** Discriminator. */
  type: "helix";

  /** Turn from one copy to the next, degrees, right-handed about `+Y`. */
  angle: number;

  /** Rise from one copy to the next along `+Y`, metres. */
  rise: number;
}
