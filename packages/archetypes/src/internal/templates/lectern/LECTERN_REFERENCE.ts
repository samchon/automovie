import type { AutoMovieArchetypeLectern } from "../../../templates/furniture/AutoMovieArchetypeLectern";

export const LECTERN_REFERENCE: Readonly<Partial<Record<AutoMovieArchetypeLectern.Dimension, number>>> = {
  width: 23 * 0.0254, depth: 15.75 * 0.0254, height: 46 * 0.0254, slope: 15,
  slab: 0.02, panel: 0.018, mass: 22.5,
};
