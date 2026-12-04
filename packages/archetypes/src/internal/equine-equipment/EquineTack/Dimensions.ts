import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";

/*
 * Dimensions consumed when assembling tack on the common equid body.
 */
/**
 * Common body and tack dimensions provided before the particular tack is
 * assembled.
 */
export type Dimensions = Readonly<
  Record<
    Exclude<AutoMovieArchetypeEquine.Dimension, "croupClearance">,
    number
  >
>;
