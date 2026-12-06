import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PAD_THICKNESS } from "./ARMOUR_PAD_THICKNESS";
import { ARMOUR_PLATE_THICKNESS } from "./ARMOUR_PLATE_THICKNESS";

/**
 * The band of each free dimension a piece's record leaves, by kind: the
 * plate's thickness, a breastplate's band applied to the thinner limb plates,
 * provisional for them, and a helmet's padding.
 */
export const ARMOUR_BANDS: Readonly<
  Record<
    AutoMovieArchetypeArmour.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeArmour.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  openHelmet: {
    thickness: ARMOUR_PLATE_THICKNESS,
    pad: ARMOUR_PAD_THICKNESS,
  },
  closedHelmet: {
    thickness: ARMOUR_PLATE_THICKNESS,
    pad: ARMOUR_PAD_THICKNESS,
  },
  brimmedHelmet: {
    thickness: ARMOUR_PLATE_THICKNESS,
    pad: ARMOUR_PAD_THICKNESS,
  },
  cuirass: { thickness: ARMOUR_PLATE_THICKNESS },
  mail: {},
  gauntlet: {
    thickness: {
      ...ARMOUR_PLATE_THICKNESS,
      provisional: true,
    },
  },
  vambrace: {
    thickness: {
      ...ARMOUR_PLATE_THICKNESS,
      provisional: true,
    },
  },
  greave: {
    thickness: {
      ...ARMOUR_PLATE_THICKNESS,
      provisional: true,
    },
  },
};
