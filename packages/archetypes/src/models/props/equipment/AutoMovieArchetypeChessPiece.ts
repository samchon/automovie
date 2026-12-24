import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CHESS_PIECE_KINDS } from "../../../internal/handheld-accessories/CHESS_PIECE_KINDS";
import { CHESS_PIECE_SIDES } from "../../../internal/handheld-accessories/CHESS_PIECE_SIDES";
import { createChessPieceArchetype } from "../../../internal/handheld-accessories/createChessPieceArchetype";

/** Constructs an upright chess piece with a base socket and precision pinch. */
export namespace AutoMovieArchetypeChessPiece {
  /**
   * Build a wooden chess piece standing on its base at Y zero.
   *
   * Each kind has its own head on a foot and a stem: a crown with a cross, a
   * coronet round a ball, a mitre, a horse's head, a tower with merlons, or a
   * ball. Its height is the tournament set's unless `fixed` states another, and
   * every other size takes its share of height or base unless stated. Side
   * selects a pale or dark finish; a knight looks toward the other side, `+Z`
   * for white. Set `rest` on a board square and grasp `grip` on the stem.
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

  /** The two accepted side labels. */
  export const SIDES: readonly Side[] = CHESS_PIECE_SIDES;

  /** Upper precision `grip` and upright `rest` at the bottom centre. */
  export type Affordance = "grip" | "rest";

  /**
   * Metres, and the measured `mass` in kilograms:
   *
   * - `height`: the whole piece.
   * - `base`: the foot's diameter; `foot`: its height.
   * - `stem`: the diameter the fingers hold; `collar`: that under the head.
   * - `head`: the head's greatest size across, a pawn's ball's diameter or a
   *   horse's head from nose to mane; `headHeight`: the head's height above the
   *   collar, all but a pawn's.
   * - `headThickness`: a horse's head from side to side.
   * - `finial`: the height of a king's cross, or of the ball on a queen or a
   *   bishop.
   * - `merlon`: the height of a rook's merlons, part of its head's; `wall`:
   *   their thickness.
   */
  export type Dimension =
    | "height"
    | "base"
    | "foot"
    | "stem"
    | "collar"
    | "head"
    | "headHeight"
    | "headThickness"
    | "finial"
    | "merlon"
    | "wall"
    | "mass";

  /** Piece kind, render side, mass, optional scene ID and sizes. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Selects the head and the tournament height. */
    kind: Kind;

    /** Sizes this kind has, in place of the tournament set's. */
    fixed?: Readonly<Partial<Record<Exclude<Dimension, "mass">, number>>>;

    /** Tints the same piece geometry for `white` or `black`. */
    side: Side;

    /** Scene object ID, defaulting to `chessPiece`. */
    id?: string;
  }
}
