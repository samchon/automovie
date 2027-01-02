import type { AutoMovieArchetypeTableware } from "../../../templates/props/household/AutoMovieArchetypeTableware";

export const TABLEWARE_REFERENCE: Readonly<Record<AutoMovieArchetypeTableware.Kind, Readonly<Partial<Record<AutoMovieArchetypeTableware.Dimension, number>>>>> = {
  plate: { thickness: 0.004 },
  platter: { thickness: 0.004, corner: 0.02 },
  saucer: { diameter: 0.12, height: 0.014, mass: 0.106, thickness: 0.004 },
};
