import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";

/**
 * A crate's boards and grip holes where the author states none. The sizes are
 * estimates that an author can state over.
 */
export const LOAD_CRATE_BUILD: Readonly<AutoMovieArchetypeLoad.ICrateBuild> = {
  wall: 0.012,
  hole: { width: 0.12, height: 0.035, drop: 0.03 },
};
