import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/**
 * The car model the draw picked, with that model's read figures.
 */
export interface ICreateCarModel {
  /** The picked model, absent when the class offers none. */
  name: AutoMovieArchetypeCar.Model | undefined;

  /** The model's read figures. */
  figures: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
}
