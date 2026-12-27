import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";

/** The making of a tape dispenser. The sizes are estimates that an author can state over. */
export const TAPE_DISPENSER_BUILD: AutoMovieArchetypePackingTools.ITapeDispenserBuild =
  {
    bar: 0.6,
    tooth: 0.2,
    gusset: 0.7,
    nose: 0.5,
    saddle: 2,
    clear: 1,
    shoulder: { width: 4, height: 3 },
    density: { roll: 0.8, hub: 0.35, steel: 7, rubber: 1.2 },
  };
