import type { AutoMovieArchetypeEasel } from "../../models/props/equipment/AutoMovieArchetypeEasel";

/**
 * A studio easel holding a canvas. No source is read: the canvas' size, its
 * centre's height for a standing painter and the mass are provisional
 * construction estimates.
 */
export const EASEL_SIZE: Readonly<AutoMovieArchetypeEasel.ISize> = {
  width: 0.5,
  height: 0.6,
  centre: 1.35,
  mass: 6,
};
