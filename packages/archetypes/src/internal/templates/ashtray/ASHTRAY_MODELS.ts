import type { AutoMovieArchetypeAshtray } from "../../../templates/props/AutoMovieArchetypeAshtray";

export const ASHTRAY_MODELS: Readonly<Record<AutoMovieArchetypeAshtray.Model, Readonly<Record<AutoMovieArchetypeAshtray.Dimension, number>>>> = {
  nachtmann: { diameter: 0.1, height: 0.03, mass: 0.258 },
  harris: { diameter: 0.168, height: 0.035, mass: 1.7 },
};
