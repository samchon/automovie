import { HUMAN_LEG_PRIOR_PRIOR } from "../../internal/leg/leg-prior/HUMAN_LEG_PRIOR_PRIOR";

/**
 * Named constants of the leg construction, in leg fractions and leg lengths,
 * shared by every person and both sides.
 *
 * Each channel holds one value per station; a natural spline carries it
 * between them. The stations are the ankle, the lower calf, the calf belly,
 * the knee, the thigh and the groin, closer together where the leg changes
 * fastest. Fitted by `test/src/executable/human-score/fitLegPrior.ts`.
 */
export namespace AutoMovieHumanLegPrior {
  /** The law's constants. */
  export const PRIOR = HUMAN_LEG_PRIOR_PRIOR;
}
