import type { AutoMovieArchetypeConsole } from "../../../templates/furniture/AutoMovieArchetypeConsole";

export const CONSOLE_REFERENCE: Readonly<Partial<Record<AutoMovieArchetypeConsole.Dimension, number>>> = {
  height: 29 * 0.0254, depth: 34.625 * 0.0254, reach: 20 * 0.0254, slab: 1.125 * 0.0254,
  panel: 0.03, sheet: 0.0015, mass: 85,
};
