import { CHESS_BOARD_REFERENCE } from "../../internal/templates/chess-board/table-prop-parts/CHESS_BOARD_REFERENCE";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { CHESS_BOARD_COLORS } from "../../internal/templates/chess-board/handheld-accessories/CHESS_BOARD_COLORS";

import { declareChessBoardPart } from "../../internal/templates/chess-board/table-prop-parts/declareChessBoardPart";

export namespace AutoMovieArchetypeChessBoard {
  /** Detail level shared by this template's authored parameter records. */
  interface IDetailOptions {
    readonly detail?: "low" | "high";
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
  export interface IParams extends IBoard, IDetailOptions {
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
  export const REFERENCE: Readonly<IBoard> = CHESS_BOARD_REFERENCE;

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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareChessBoardPart(params);
  }
}
