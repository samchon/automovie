import type { AutoMovieArchetypeChessPiece } from "../../props/AutoMovieArchetypeChessPiece";

/*
 * The recipe values AutoMovieArchetypeChessPiece publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** The six admitted piece kinds in descending model height. */
const KINDS: readonly AutoMovieArchetypeChessPiece.Kind[] = [
  "king",
  "queen",
  "bishop",
  "knight",
  "rook",
  "pawn",
];

/** The two accepted side labels, with `white` as the default. */
const SIDES: readonly AutoMovieArchetypeChessPiece.Side[] = [
  "white",
  "black",
];

export const ChessPieceRecipe = {
  KINDS,
  SIDES,
} as const;
