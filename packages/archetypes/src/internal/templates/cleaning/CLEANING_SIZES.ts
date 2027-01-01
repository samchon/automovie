import type { AutoMovieArchetypeCleaning } from "../../../templates/props/AutoMovieArchetypeCleaning";

export const CLEANING_SIZES: Readonly<Record<AutoMovieArchetypeCleaning.Kind, Readonly<Record<AutoMovieArchetypeCleaning.Dimension, number>>>> = {
  cloth: { width: 0.16, length: 0.16, thickness: 0.012, mass: 0.019 },
  sponge: { width: 2.6 * 0.0254, length: 4.4 * 0.0254, thickness: 0.65 * 0.0254, mass: 0.012 },
};
