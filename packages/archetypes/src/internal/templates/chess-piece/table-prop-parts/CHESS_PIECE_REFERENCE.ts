import type { AutoMovieArchetypeChessPiece } from "../../../../templates/props/AutoMovieArchetypeChessPiece";

export const CHESS_PIECE_REFERENCE: Readonly<
  Record<AutoMovieArchetypeChessPiece.Kind, Readonly<Pick<AutoMovieArchetypeChessPiece.IParams, "side" | "mass">>>
> = {
  king: { side: "white", mass: 0.048 },
  queen: { side: "white", mass: 0.043 },
  bishop: { side: "white", mass: 0.035 },
  knight: { side: "white", mass: 0.031 },
  rook: { side: "white", mass: 0.028 },
  pawn: { side: "white", mass: 0.025 },
};
