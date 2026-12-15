import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";

/**
 * The read layup the draw picked for the hull, as its figures.
 */
export interface IBoatLayup {
  /** The layup's read figures. */
  figures: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
}
