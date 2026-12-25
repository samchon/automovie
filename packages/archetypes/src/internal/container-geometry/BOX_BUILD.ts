import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";

/** The build of a carton. The sizes are estimates that an author can state over. */
export const BOX_BUILD: AutoMovieArchetypeBox.IBuild = {
  board: 0.004,
  bar: { radius: 0.018, length: 0.22, stand: 0.065, mount: 0.012 },
};
