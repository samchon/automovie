import { HUMAN_HEAD_PRIOR_PRIOR } from "../../../internal/head/head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Named constants of the head and ear construction, shared by every person and
 * both sides.
 *
 * The head is built from Farkas landmarks placed by their published
 * definitions and population relations. Lengths taken from a published
 * norm are written in that norm's millimetres and scaled by the person's face
 * height over the norm's (`profile.unit`), so a constant never fixes a size.
 * Values read on the private references rather than published are marked
 * "Observed": each is a mean over the four references in the stated
 * normalisation, checked on each reference held out from the other three,
 * and is to be replaced by a published value or confirmed by the reference
 * section curves.
 */
export namespace AutoMovieHumanHeadPrior {
  /** The population's prior. */
  export const PRIOR = HUMAN_HEAD_PRIOR_PRIOR;
}
