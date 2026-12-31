import type { AutoMovieArchetypeChessPiece } from "../../../../../templates/props/AutoMovieArchetypeChessPiece";
import { kindsOf } from "../authored-measures/kindsOf";

/** The six admitted piece kinds in descending model height. */
export const CHESS_PIECE_KINDS: readonly AutoMovieArchetypeChessPiece.Kind[] = kindsOf<AutoMovieArchetypeChessPiece.Kind>(
  {
    king: true,
    queen: true,
    bishop: true,
    knight: true,
    rook: true,
    pawn: true,
  },
);
