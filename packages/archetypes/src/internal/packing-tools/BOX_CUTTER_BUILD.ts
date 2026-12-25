import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** The making of a box cutter. The sizes are estimates that an author can state over. */
export const BOX_CUTTER_BUILD: AutoMovieArchetypePackingTools.IBoxCutterBuild = {
  density: 7,
  slant: 0.6,
  stemWide: 0.75,
  stemLong: 0.6,
  ridge: 0.84,
  hollow: { long: 0.36, up: 0.7 },
};
