import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/**
 * The tyre the draw fitted to the picked model, with that tyre's figures.
 */
export interface ICreateCarFitted {
  /** The fitted tyre's figures. */
  figures: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
}
