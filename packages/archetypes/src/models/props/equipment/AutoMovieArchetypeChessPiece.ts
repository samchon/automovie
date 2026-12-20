import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { CHESS_PIECE_KINDS } from "../../../internal/handheld-accessories/CHESS_PIECE_KINDS";
import { CHESS_PIECE_SIDES } from "../../../internal/handheld-accessories/CHESS_PIECE_SIDES";
import { createChessPieceArchetype } from "../../../internal/handheld-accessories/createChessPieceArchetype";

/** Constructs an upright chess piece with a base socket and precision pinch. */
export namespace AutoMovieArchetypeChessPiece {
  /**
   * Build a wooden chess piece standing on its base at Y zero.
   *
   * Each kind uses the fixed profile at its recorded height. Side selects a
   * pale or dark finish for the same sized piece. Set `base` on a board square
   * and grasp `grip` near the head.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeChessPiece.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChessPiece.Affordance,
    AutoMovieArchetypeChessPiece.Dimension
  > {
    return createChessPieceArchetype(params);
  }

  /**
   * The piece, which sets its size: `king`, `queen`, `bishop`, `knight`, `rook`
   * or `pawn`.
   */
  export type Kind = "king" | "queen" | "bishop" | "knight" | "rook" | "pawn";

  /** The six admitted piece kinds in descending model height. */
  export const KINDS: readonly Kind[] = CHESS_PIECE_KINDS;

  /** Selects the light `white` or dark `black` render finish. */
  export type Side = "white" | "black";

  /** The two accepted side labels, with `white` as the default. */
  export const SIDES: readonly Side[] = CHESS_PIECE_SIDES;

  /** Upper precision `grip` and upright `base` at the bottom centre. */
  export type Affordance = "grip" | "base";

  /** Piece height and base diameter in metres, and estimated mass in kilograms. */
  export type Dimension = "height" | "base" | "mass";

  /** Required piece kind and optional render side and scene ID. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** Selects one of six fixed piece heights. */
    kind: Kind;

    /**
     * Tints the same piece geometry for `white` or `black`. Defaults to
     * `white`.
     */
    side?: Side;

    /** Scene object ID, defaulting to `chessPiece`. */
    id?: string;
  }
}
