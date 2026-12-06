import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";

/**
 * One read boat's or option's figures by dimension.
 */
export type BoatModelFigures = Readonly<
  Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>
>;
