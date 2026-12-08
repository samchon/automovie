import type { AutoMovieArchetypeMotorcycle } from "../../vehicles/AutoMovieArchetypeMotorcycle";

/**
 * The motorcycle model the draw picked, as its read figures.
 */
export interface IMotorcycleModel {
  /** The model's read figures. */
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeMotorcycle.Dimension, number>>
  >;
}
