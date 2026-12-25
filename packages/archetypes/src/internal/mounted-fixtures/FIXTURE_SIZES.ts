import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * The size of each fixture that its author may leave out, metres and degrees.
 *
 * - `board.trayHeight`: the height of a tray's front, estimated.
 * - `cellFront.flatWidth`: a flat bar's width across the grille, estimated; the
 *   rules read give its thickness only.
 * - `lever.rise`: a DIN 6337 lever's arm off the plane square to its bore, the
 *   drawing's 20 degrees.
 * - `mirror.glass`: the 1/4 in that Bobrick's B-290 technical data gives for its
 *   wall mirror.
 */
export const FIXTURE_SIZES = {
  board: { trayHeight: 0.02 },
  cellFront: { flatWidth: 0.05 },
  lever: { rise: 20 },
  mirror: { glass: 0.25 * AutoMovieArchetypeUnits.INCH },
} as const;
