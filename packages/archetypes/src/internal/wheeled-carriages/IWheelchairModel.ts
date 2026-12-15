import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";

/**
 * The wheelchair model the draw picked, with that model's read figures.
 */
export interface IWheelchairModel {
  /** The picked model, absent when none was read for the kind. */
  name: AutoMovieArchetypeWheelchair.Model | undefined;

  /** The model's read figures. */
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
  >;
}
