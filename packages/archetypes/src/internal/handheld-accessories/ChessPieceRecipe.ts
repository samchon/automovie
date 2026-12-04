import type { AutoMovieArchetypeChessPiece } from "../../props/AutoMovieArchetypeChessPiece";

/*
 * The recipe values AutoMovieArchetypeChessPiece publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace ChessPieceRecipe {
  /* The six admitted piece kinds in descending model height. */
  export const KINDS: readonly AutoMovieArchetypeChessPiece.Kind[] = [
    "king",
    "queen",
    "bishop",
    "knight",
    "rook",
    "pawn",
  ];

  /* The two accepted side labels, with `white` as the default. */
  export const SIDES: readonly AutoMovieArchetypeChessPiece.Side[] = [
    "white",
    "black",
  ];
}
