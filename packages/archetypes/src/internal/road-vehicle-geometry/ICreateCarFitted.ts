import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/**
 * The tyre the draw fitted to the picked model, with that tyre's figures.
 */
export interface ICreateCarFitted {
  /** Catalogue name when a separate tyre was selected. */
  name: AutoMovieArchetypeCar.Tyre | undefined;
  /** The fitted tyre's figures. */
  figures: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
}
