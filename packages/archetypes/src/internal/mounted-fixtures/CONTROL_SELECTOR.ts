import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * A three-position selector head, metres, degrees and kilograms.
 *
 * `head` is its diameter, `proud` how far it stands off the panel, and `turn`
 * the way to either side of the middle.
 *
 * @reference Schneider Electric, Harmony XB4 ZB4BD3 data sheet,
 *   https://assets.cef.co.uk/downloads/pdg/tele_zb4bd3_datasheet/tele_zb4bd3_datasheet.pdf:
 *   all four figures.
 */
export const CONTROL_SELECTOR: Readonly<AutoMovieArchetypeControl.ISelector> = {
  head: 28.5 * AutoMovieArchetypeUnits.MILLIMETRE,
  proud: 27 * AutoMovieArchetypeUnits.MILLIMETRE,
  turn: 45,
  mass: 0.04,
};
