import type { AutoMovieArchetypeWoodStock } from "../../models/props/tool/AutoMovieArchetypeWoodStock";

/** Authored layouts of the board and the sawhorse; nothing was measured. */
export const WOOD_STOCK_REFERENCE: Readonly<{
  board: Readonly<Record<AutoMovieArchetypeWoodStock.BoardDimension, number>>;
  sawhorse: Readonly<
    Record<AutoMovieArchetypeWoodStock.SawhorseDimension, number>
  >;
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
