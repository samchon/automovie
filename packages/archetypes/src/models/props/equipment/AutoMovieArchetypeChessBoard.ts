import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CHESS_BOARD_COLORS } from "../../../internal/handheld-accessories/CHESS_BOARD_COLORS";
import { createChessBoardArchetype } from "../../../internal/handheld-accessories/createChessBoardArchetype";
import { drawChessBoard } from "../../../internal/handheld-accessories/drawChessBoard";
import { declareChessBoardPart } from "../../../internal/table-prop-parts/declareChessBoardPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a wooden chessboard with a printable top and named square sockets. */
export namespace AutoMovieArchetypeChessBoard {
  /**
   * White plays from -Z toward +Z. The files run from a at White's left hand, +X,
   * to h at -X, and the ranks from 1 to 8 along +Z, on the upper surface. The
   * 32 dark squares are painted on the light board, a1 and h8 among them.
   *
   * Use `detail: "high"` to show the moulded edge round the board.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeChessBoard.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChessBoard.Affordance,
    AutoMovieArchetypeChessBoard.Dimension
  > {
    const { detail, ...board } = params;
    return dressModel(
      createChessBoardArchetype(board),
      detail,
      [],
      drawChessBoard,
    );
  }

  /** Column coordinate `a` through `h` from White's left to right, in order of decreasing model X. */
  export type File = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h";

  /** Row coordinate `1` through `8` in order of increasing model Z. */
  export type Rank = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8";

  /** Square ID formed by its file then rank, such as `e4`. */
  export type Square = `${File}${Rank}`;

  /** Printable `top` on the wooden slab and 64 named piece placement sockets. */
  export type Affordance = "top" | Square;

  /** Square side and whole board side in metres, and board mass in kilograms. */
  export type Dimension = "square" | "side" | "border" | "thickness" | "mass";

  /** What of a chessboard has a colour of its own. */
  export type Colored = keyof typeof CHESS_BOARD_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CHESS_BOARD_COLORS;

  /** Measurements and source for the board. */
  export interface IParams extends IBoard, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `chessBoard`. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Record of square size, uniform border, slab thickness and mass. */
  export interface IBoard {
    /**
     * Square side in metres. A tournament board has 0.05 to 0.06 (FIDE Standards
     * of Chess Equipment, section 3.3, through February 2026).
     */
    square: number;

    /** Border on each side in metres. */
    border: number;

    /** Board thickness in metres. */
    thickness: number;

    /** Board mass in kilograms. */
    mass: number;
  }

  /**
   * Reference tournament chessboard specimen (55 mm FIDE midpoint square, 20 mm
   * border, 15 mm thickness, 1.2 kg mass). Pass all four dimensions explicitly
   * to `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<IBoard> = {
    square: 0.055,
    border: 0.02,
    thickness: 0.015,
    mass: 1.2,
  };

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE}, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<"square" | "border" | "thickness", PartMeasure>>> {
    /** Mass of the board, kilograms. Absent, that of {@link REFERENCE} or by wood density. */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a wooden chessboard resting on the origin with `top` and all 64 named squares (`a1`..`h8`).
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareChessBoardPart(params, REFERENCE);
  }
}
