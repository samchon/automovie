import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { ICartridgeBoxTins } from "./ICartridgeBoxTins";

/*
 * The soldier's cartridge box among the holsters: the 1841 Ordnance Manual's
 * infantry box, its two tins and its flap, and the builder that lays them, kept
 * apart from `createHolster` so each file stays within its size.
 */
/**
 * A cartridge box's tins' upper parts, read at the 1841 Ordnance Manual: each
 * tin has two, 2.7 in deep, one 2 x 1.35 in for 6 cartridges and one 1.35 in
 * square for 4, and the box holds two tins. `cells` gives each part's
 * cartridges as rows along the box's length by columns across it, the
 * arrangement that fills each part's read size with its read count.
 */
export const CARTRIDGE_BOX_TINS: Readonly<ICartridgeBoxTins> = {
  count: 2,
  parts: [
    {
      length: 2 * AutoMovieArchetypeUnits.INCH,
      across: 1.35 * AutoMovieArchetypeUnits.INCH,
      rows: 3,
      columns: 2,
    },
    {
      length: 1.35 * AutoMovieArchetypeUnits.INCH,
      across: 1.35 * AutoMovieArchetypeUnits.INCH,
      rows: 2,
      columns: 2,
    },
  ],
};
