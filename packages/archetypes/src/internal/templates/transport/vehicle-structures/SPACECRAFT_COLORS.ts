import type { AutoMovieArchetypeSpacecraft } from "../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";

/** Authored colors of a spacecraft, which its author may replace. */
export const SPACECRAFT_COLORS: Readonly<Record<AutoMovieArchetypeSpacecraft.Colored, string>> = {
  hull: "#aab6bb",
  deck: "#64717a",
  hatch: "#d18a47",
  glass: "#284955",
  rails: "#dfb144",
};
