import type { AutoMovieArchetypeChessBoard } from "../../models/props/equipment/AutoMovieArchetypeChessBoard";

/**
 * FIDE's Standards of Chess Equipment, section 3.3: "The side of the square
 * should measure 5-6 cm. Four pawns should fit on one square"
 * (handbook.fide.com, version effective until 28 February 2026, read
 * 2026-11-21). The board's border, thickness and mass are not read, so they are
 * provisional estimates.
 */
export const CHESS_BOARD: Readonly<AutoMovieArchetypeChessBoard.IBoard> = {
  square: 0.055,
  border: 0.02,
  thickness: 0.015,
  mass: 1.2,
};
