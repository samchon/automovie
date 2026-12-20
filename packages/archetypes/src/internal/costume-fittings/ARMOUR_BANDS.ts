import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PLATE_THICKNESS } from "./ARMOUR_PLATE_THICKNESS";

/** The breastplate is the only profile with a sourced gauge range. */
export const ARMOUR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeArmour.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeArmour.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  openHelmet: {},
  closedHelmet: {},
  brimmedHelmet: {},
  cuirass: { thickness: ARMOUR_PLATE_THICKNESS },
  mail: {},
  gauntlet: {},
  vambrace: {},
  greave: {},
};
