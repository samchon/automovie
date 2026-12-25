import type { AutoMovieArchetypeTablet } from "../../models/props/instrument/AutoMovieArchetypeTablet";

/** The build of a tablet. The sizes are estimates that an author can state over. */
export const TABLET_BUILD: AutoMovieArchetypeTablet.IBuild = {
  glass: 0.15,
  corner: 0.07,
  display: { width: 0.88, height: 0.91, corner: 0.035 },
  lens: { x: -0.42, y: 0.95, diameter: 0.045 },
  topButton: {
    at: 0.36,
    length: 0.09,
    breadth: 0.4,
    depth: 0.3,
    travel: 0.08,
    plate: 1.2,
    opening: 1.08,
    room: 1.5,
  },
};
