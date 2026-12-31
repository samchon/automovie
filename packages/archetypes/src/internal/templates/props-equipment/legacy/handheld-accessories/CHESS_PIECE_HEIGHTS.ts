import type { AutoMovieArchetypeChessPiece } from "../../../../../templates/props/AutoMovieArchetypeChessPiece";

/**
 * The heights of a tournament set, taken when no height is stated. FIDE's
 * Standards of Chess Equipment, section 2.3: "King – 9.5 cm", "Queen –
 * 8.5 cm", "Bishop – 7 cm", "Knight – 6 cm", "Rook – 5.5 cm", "Pawn – 5 cm";
 * section 2.4: "The diameter of a piece's base should measure 40-50% of its
 * height" (handbook.fide.com, version effective until 28 February 2026, read
 * 2026-11-21). The base is taken at 45 percent. The author supplies each piece's mass.
 */
export const CHESS_PIECE_HEIGHTS: Readonly<Record<AutoMovieArchetypeChessPiece.Kind, number>> = {
  king: 0.095,
  queen: 0.085,
  bishop: 0.07,
  knight: 0.06,
  rook: 0.055,
  pawn: 0.05,
};
