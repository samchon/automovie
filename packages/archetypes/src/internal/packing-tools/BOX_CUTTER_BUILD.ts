import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** The making of a box cutter. All of it is authored: none was measured. */
export const BOX_CUTTER_BUILD: AutoMovieArchetypePackingTools.IBoxCutterBuild = {
  density: 7,
  slant: 0.6,
  stemWide: 0.75,
  stemLong: 0.6,
  ridge: 0.84,
  hollow: { long: 0.36, up: 0.7 },
  paint: { body: "#e0662a", blade: "#c8ccd2", slider: "#24272b" },
};
