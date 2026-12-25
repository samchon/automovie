import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";

/** The colours of a moving walkway, which are chosen and which an author can state over. */
export const MOVING_WALKWAY_COLORS: Readonly<
  Record<AutoMovieArchetypeMovingWalkway.Colored, string>
> = {
  landings: "#8a8f96",
  pallets: "#3a3f46",
  skirts: "#a7abb0",
  panels: "#b9cbd2",
  rails: "#111111",
};
