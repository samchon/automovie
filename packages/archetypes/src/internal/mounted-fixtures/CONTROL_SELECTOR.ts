import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The selector head read, metres, degrees and kilograms: Schneider Electric
 * Harmony XB4 ZB4BD3, head 28.5 mm across standing 27 mm proud of the panel,
 * "3 positions +/- 45°", product weight 0.04 kg
 * (https://assets.cef.co.uk/downloads/pdg/tele_zb4bd3_datasheet/tele_zb4bd3_datasheet.pdf).
 */
export const CONTROL_SELECTOR: Readonly<AutoMovieArchetypeControl.ISelector> = {
  head: 28.5 * AutoMovieArchetypeUnits.MILLIMETRE,
  proud: 27 * AutoMovieArchetypeUnits.MILLIMETRE,
  turn: 45,
  mass: 0.04,
};
