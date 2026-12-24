import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";

/** What every piece has: its size, its foot and its stem. */
const COMMON = ["height", "base", "foot", "stem", "collar", "mass"] as const;

/** The dimensions each kind of piece has. */
export const CHESS_PIECE_DIMENSIONS: Readonly<
  Record<
    AutoMovieArchetypeChessPiece.Kind,
    readonly AutoMovieArchetypeChessPiece.Dimension[]
  >
> = {
  king: [...COMMON, "head", "headHeight", "finial"],
  queen: [...COMMON, "head", "headHeight", "finial"],
  bishop: [...COMMON, "head", "headHeight", "finial"],
  knight: [...COMMON, "head", "headHeight", "headThickness"],
  rook: [...COMMON, "head", "headHeight", "merlon", "wall"],
  pawn: [...COMMON, "head"],
};
