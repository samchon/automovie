import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";

/**
 * A cannon's drawn and read dimensions.
 */
export type CannonPiecesDrawn = Readonly<
  Partial<Record<AutoMovieArchetypeCannon.Dimension, number>>
>;
