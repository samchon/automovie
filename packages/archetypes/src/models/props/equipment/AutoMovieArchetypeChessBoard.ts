import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createChessBoardArchetype } from "../../../internal/handheld-accessories/createChessBoardArchetype";

/** Constructs a wooden chessboard with a printable top and named square sockets. */
export namespace AutoMovieArchetypeChessBoard {
  /**
   * The grid runs from a1 to h8 along +X and +Z on the upper surface.
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeChessBoard.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChessBoard.Affordance,
    AutoMovieArchetypeChessBoard.Dimension
  > {
    return createChessBoardArchetype(params);
  }

  /** Column coordinate `a` through `h` in order of increasing model X. */
  export type File = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h";

  /** Row coordinate `1` through `8` in order of increasing model Z. */
  export type Rank = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8";

  /** Square ID formed by its file then rank, such as `e4`. */
  export type Square = `${File}${Rank}`;

  /** Printable `top` on the wooden slab and 64 named piece placement sockets. */
  export type Affordance = "top" | Square;

  /** Square side and whole board side in metres, and board mass in kilograms. */
  export type Dimension = "square" | "side" | "border" | "thickness" | "mass";

  /** Measurements and source for the board. */
  export interface IParams extends IBoard {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `chessBoard`. */
    id?: string;
  }

  /** Record of square size, uniform border, slab thickness and mass. */
  export interface IBoard {
    /** Square side in metres, FIDE section 3.3 (50 to 60 mm). */
    square: number;

    /** Border on each side in metres. */
    border: number;

    /** Board thickness in metres. */
    thickness: number;

    /** Board mass in kilograms. */
    mass: number;
  }
}
