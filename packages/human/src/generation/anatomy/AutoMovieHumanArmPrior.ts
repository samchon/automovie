import { HUMAN_ARM_PRIOR_PRIOR } from "../../internal/arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * Named constants of the arm construction: the population's arm and hand, and
 * the lines that read a person's lengths and tapes.
 *
 * The hand is held in its own axes: `a` along it from the origin past the
 * wrist, `b` across it toward the thumb, `c` through it toward the palm. The
 * rows of a star are harmonics of the skin's radius about a point inside it,
 * measured in the section's own half extents so a flat section keeps its ends.
 */
export namespace AutoMovieHumanArmPrior {
  /** The law's constants. */
  export const PRIOR = HUMAN_ARM_PRIOR_PRIOR;
}
