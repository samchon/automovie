import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** The making of a tape dispenser. All of it is authored: none was measured. */
export const TAPE_DISPENSER_BUILD: AutoMovieArchetypePackingTools.ITapeDispenserBuild =
  {
    bar: 0.6,
    tooth: 0.2,
    gusset: 0.7,
    density: { roll: 0.8, hub: 0.35, steel: 7, rubber: 1.2 },
    paint: {
      handle: "#26292d",
      frame: "#b3261e",
      steel: "#aeb4bb",
      roll: "#c9a25e",
      tape: "#d8b877",
      roller: "#3a3d41",
    },
  };
