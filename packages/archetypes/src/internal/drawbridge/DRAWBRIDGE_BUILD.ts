import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** The authored build of a drawbridge whose author states none. */
export const DRAWBRIDGE_BUILD: AutoMovieArchetypeDrawbridge.IBuild = {
  planks: 14,
  joint: 0.008,
  sill: { height: 0.4, depth: 0.3 },
  rest: { height: 0.2, depth: 0.25 },
};
