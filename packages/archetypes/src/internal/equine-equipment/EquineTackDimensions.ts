import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";

/*
 * Dimensions consumed when assembling tack on the common equid body.
 */
/**
 * Common body and tack dimensions provided before the particular tack is
 * assembled.
 */
export type EquineTackDimensions = Readonly<
  Record<
    Exclude<AutoMovieArchetypeEquine.Dimension, "croupClearance">,
    number
  >
>;
