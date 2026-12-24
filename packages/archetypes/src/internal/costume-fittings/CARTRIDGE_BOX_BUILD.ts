import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";

/**
 * The inside and the back of a cartridge box. The tins are the 1841 manual's;
 * their sheet, its color and the loops are authored.
 */
export const CARTRIDGE_BOX_BUILD: AutoMovieArchetypeHolster.IBoxBuild = {
  tins: CARTRIDGE_BOX_PLACES,
  sheet: 0.0005,
  loops: {
    gap: 0.005,
    leather: 0.003,
    breadth: 0.025,
    reach: 0.06,
    apart: 0.12,
  },
  belt: 0.1,
  strap: 0.035,
  tinColor: "#b9bcc0",
};
