import type { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";

/**
 * A sign's cap, bar and warning where the author states none. The sizes are
 * estimates that an author can state over.
 */
export const WET_FLOOR_SIGN_BUILD: Readonly<AutoMovieArchetypeFloorHazardPatch.ISignBuild> = {
  bar: 0.12,
  rod: 0.009,
  rise: 0.05,
  cap: 0.03,
  capDepth: 4,
  warning: {
    outline: [
      { x: -0.35, y: -0.25 },
      { x: 0.35, y: -0.25 },
      { x: 0, y: 0.35 },
    ],
    hole: [
      { x: -0.24, y: -0.19 },
      { x: 0.24, y: -0.19 },
      { x: 0, y: 0.23 },
    ],
  },
};
