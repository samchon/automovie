import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";

/**
 * The read hull the draw picked, with that hull's figures.
 */
export interface IBoatHullModel {
  /** The picked hull, absent when the kind offers none. */
  name: AutoMovieArchetypeBoat.Model | undefined;

  /** The hull's read figures. */
  figures: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>;
}
