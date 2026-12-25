import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";

/** One layout of the board and one of the sawhorse. The sizes are estimates that an author can state over. */
export const WOOD_STOCK_REFERENCE: Readonly<{
  board: Readonly<Record<AutoMovieArchetypeWoodStock.BoardDimension, number>>;
  sawhorse: AutoMovieArchetypeWoodStock.ISawhorseMeasures;
}> = {
  board: {
    length: 1.2,
    width: 0.14,
    thickness: 0.02,
    cut: 0.35,
    hold: 0.55,
    mass: 1.7,
  },
  sawhorse: {
    height: 0.62,
    length: 0.8,
    width: 0.09,
    beamDepth: 0.045,
    spread: 0.46,
    legDiameter: 0.035,
    mass: 5,
  },
};
