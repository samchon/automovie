import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs a wooden chessboard with a printable top and named square sockets. */
export namespace AutoMovieArchetypeChessBoard {
  /**
   * Build a 0.48 metre square wooden board with its lower centre at the origin.
   *
   * Its 0.055 metre squares run from `a` to `h` along `+X` and rank `1` to `8`
   * along `+Z`. The upright square sockets and `top` surface are at Y 0.015
   * metres. Scene graphics can print on the plain slab.
   *
   * @param params Optional scene ID, defaulting to `chessBoard`.
   * @returns The fixed board with 64 placement sockets and the material-owned
   *   top.
   */
  export function create(
    params: AutoMovieArchetypeChessBoard.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeChessBoard.Affordance,
    AutoMovieArchetypeChessBoard.Dimension
  > {
    const side: number = 8 * BOARD.square + 2 * BOARD.border;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeChessBoard.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "chessBoard",
        { square: "m", side: "m", mass: "kg" },
        undefined,
      );
    draw.derive("square", BOARD.square);
    draw.derive("side", side);
    draw.derive("mass", BOARD.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeChessBoard.Affordance,
      AutoMovieArchetypeChessBoard.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "chessBoard",
      name: "chessboard",
      material: "wood",
      draw,
    });
    builder.box(
      "board",
      AutoMovieEngineVector3.create(side, BOARD.thickness, side),
      AutoMovieEngineVector3.create(0, BOARD.thickness / 2, 0),
      { color: "#b58b5a" },
    );
    builder.affordance({
      id: "top",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, BOARD.thickness, 0),
      ),
      extent: null,
      materialPart: "board",
      width: side,
      depth: side,
    });
    FILES.forEach((file: AutoMovieArchetypeChessBoard.File, i: number): void =>
      RANKS.forEach(
        (rank: AutoMovieArchetypeChessBoard.Rank, j: number): void => {
          builder.affordance({
            id: `${file}${rank}`,
            kind: "socket",
            frame: AutoMovieArchetypeFrame.upright(
              AutoMovieEngineVector3.create(
                (i - 3.5) * BOARD.square,
                BOARD.thickness,
                (j - 3.5) * BOARD.square,
              ),
            ),
            extent: null,
          });
        },
      ),
    );
    return builder.build(BOARD.mass);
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
  export type Dimension = "square" | "side" | "mass";

  /** Optional scene ID for the fixed-size board. */
  export interface IParams {
    /** Scene object ID, defaulting to `chessBoard`. */
    id?: string;
  }

  /** Record of square size, uniform border, slab thickness and mass. */
  export interface IBoard {
    /** Fixed 0.055 metre side length of each square. */
    square: number;

    /** Estimated border outside the eight squares, 0.02 metres on each side. */
    border: number;

    /** Estimated 0.015 metre slab thickness and playing surface height. */
    thickness: number;

    /** Estimated whole-board mass, 1.2 kilograms. */
    mass: number;
  }
}

/*
 * FIDE's Standards of Chess Equipment, section 3.3: "The side of the square
 * should measure 5-6 cm. Four pawns should fit on one square"
 * (handbook.fide.com, version effective until 28 February 2026, read
 * 2026-11-21). The board's border, thickness and mass are not read, so they are
 * provisional estimates.
 */
const BOARD: Readonly<AutoMovieArchetypeChessBoard.IBoard> = {
  square: 0.055,
  border: 0.02,
  thickness: 0.015,
  mass: 1.2,
};

/*
 * The files from White's left, along `+X`.
 */
const FILES: readonly AutoMovieArchetypeChessBoard.File[] = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "h",
];

/*
 * The ranks from White's side, along `+Z`.
 */
const RANKS: readonly AutoMovieArchetypeChessBoard.Rank[] = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
];
