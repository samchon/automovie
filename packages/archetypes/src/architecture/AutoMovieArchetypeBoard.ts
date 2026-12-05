import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { BOARD_DIMENSIONS_CLARIDGE } from "../internal/mounted-fixtures/BOARD_DIMENSIONS_CLARIDGE";
import { BOARD_DIMENSIONS_GHENT_059 } from "../internal/mounted-fixtures/BOARD_DIMENSIONS_GHENT_059";
import { BOARD_DIMENSIONS_GHENT_M1 } from "../internal/mounted-fixtures/BOARD_DIMENSIONS_GHENT_M1";
import { BOARD_DIMENSIONS_LETHBRIDGE } from "../internal/mounted-fixtures/BOARD_DIMENSIONS_LETHBRIDGE";
import { sizedBoardDimensions } from "../internal/mounted-fixtures/sizedBoardDimensions";

import { createBoardArchetype } from "../internal/mounted-fixtures/createBoardArchetype";

/**
 * Creates a deterministic board fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeBoard {
  /**
   * A wall board: a whiteboard, a blackboard or a cork notice board.
   *
   * The board is one of its maker's standard sizes, given or drawn from the
   * seed. It hangs in the `XY` plane with the wall at `z = 0` behind it and its
   * face toward `+Z`, its bottom edge at the drawn mounting height: a
   * whiteboard at the classroom standard's, the others on the floor's line for
   * a production to raise, since no source read mounts them. `face` is the
   * writing or pinning face, its `+Y` out of the board; a whiteboard's or
   * blackboard's `tray` is its tray's front edge along its foot, a ledge a
   * marker or chalk rests on.
   *
   * @param params The kind, its size and any dimension the author fixes.
   * @param seed The seed that draws the size when it is not given and every
   *   dimension left free inside its band; absent, the kind's first size and
   *   the middle of each band.
   * @throws {AutoMovieArchetypeRefusal} For a size the kind's maker does not
   *   list, a fixed dimension outside its band, or one only another kind has.
   */
  export function create(
    params: AutoMovieArchetypeBoard.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBoard.Affordance,
    AutoMovieArchetypeBoard.Dimension
  > {
    return createBoardArchetype(params, seed);
  }

  /**
   * The kinds of wall board:
   *
   * - `whiteboard`: a marker whiteboard with a tray, hung at the classroom
   *   standard's height.
   * - `blackboard`: a chalk blackboard with a tray.
   * - `noticeBoard`: a cork notice board, without a tray.
   */
  export type Kind = "whiteboard" | "blackboard" | "noticeBoard";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "whiteboard",
    "blackboard",
    "noticeBoard",
  ];

  /**
   * The affordance ids:
   *
   * - `face`: the writing or pinning face.
   * - `tray`: a whiteboard's or blackboard's tray front edge, a ledge along `X`.
   */
  export type Affordance = "face" | "tray";

  /**
   * The read size names each kind selects from in `SIZES`, `never` for a kind
   * without read sizes.
   */
  export interface IKindSizes {
    /** Ghent M1's whiteboard sizes, height by width, inches. */
    whiteboard:
      | "24x36-7/16"
      | "36-7/16x48-15/32"
      | "36-7/16x60-15/32"
      | "48-15/32x48-15/32"
      | "48-15/32x60-15/32"
      | "48-15/32x72-1/2"
      | "48-15/32x87-29/32"
      | "48-15/32x96-17/32"
      | "48-15/32x120-19/32"
      | "48-15/32x144-19/32"
      | "48-15/32x192-19/32";

    /** Claridge's chalkboard sizes, height by width, feet. */
    blackboard:
      | "2x3ft"
      | "2x4ft"
      | "3x4ft"
      | "4x4ft"
      | "4x5ft"
      | "4x6ft"
      | "4x8ft"
      | "4x10ft"
      | "4x12ft"
      | "4x14ft"
      | "4x16ft";

    /** Ghent 059's notice board sizes, height by width, feet. */
    noticeBoard: "3x5ft" | "4x4ft" | "4x5ft" | "4x6ft" | "4x8ft";
  }

  /**
   * The standard sizes read, height by width: Ghent M1's whiteboards in inches,
   * Claridge's chalkboards and Ghent 059's notice boards in feet.
   */
  export type Size = IKindSizes[Kind];

  /**
   * Each kind's standard sizes with the height and width each gives, metres,
   * its default first.
   */
  export const SIZES: Readonly<{
    [K in Kind]: Readonly<
      Partial<
        Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
      >
    >;
  }> = {
    whiteboard: sizedBoardDimensions([
      "24x36-7/16",
      "36-7/16x48-15/32",
      "36-7/16x60-15/32",
      "48-15/32x48-15/32",
      "48-15/32x60-15/32",
      "48-15/32x72-1/2",
      "48-15/32x87-29/32",
      "48-15/32x96-17/32",
      "48-15/32x120-19/32",
      "48-15/32x144-19/32",
      "48-15/32x192-19/32",
    ]),
    blackboard: sizedBoardDimensions([
      "2x3ft",
      "2x4ft",
      "3x4ft",
      "4x4ft",
      "4x5ft",
      "4x6ft",
      "4x8ft",
      "4x10ft",
      "4x12ft",
      "4x14ft",
      "4x16ft",
    ]),
    noticeBoard: sizedBoardDimensions([
      "3x5ft",
      "4x4ft",
      "4x5ft",
      "4x6ft",
      "4x8ft",
    ]),
  };

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`: the board, its standard size's.
   * - `depth`: its frame off the wall.
   * - `tray`: a tray's projection from the wall.
   * - `mount`: a whiteboard's bottom edge above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "tray"
    | "mount"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    height: "m",
    depth: "m",
    tray: "m",
    mount: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Exclude<Dimension, "width" | "height">, number>
  > {
    /** Which board. */
    kind: K;

    /** One of the kind's standard sizes; drawn from the seed when absent. */
    size?: IKindSizes[K];

    /** The model's id, unique in a scene; `board` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    whiteboard: {
      depth: AutoMovieArchetypeBand.metres(
        (5 / 8) * AutoMovieArchetypeUnits.INCH,
        (5 / 8) * AutoMovieArchetypeUnits.INCH,
        BOARD_DIMENSIONS_GHENT_M1,
      ),
      tray: AutoMovieArchetypeBand.metres(
        (3 + 1 / 8) * AutoMovieArchetypeUnits.INCH,
        (3 + 1 / 8) * AutoMovieArchetypeUnits.INCH,
        BOARD_DIMENSIONS_GHENT_M1,
      ),
      mount: AutoMovieArchetypeBand.metres(
        915 * AutoMovieArchetypeUnits.MILLIMETRE,
        915 * AutoMovieArchetypeUnits.MILLIMETRE,
        BOARD_DIMENSIONS_LETHBRIDGE,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        5,
        40,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    blackboard: {
      depth: AutoMovieArchetypeBand.metres(
        0.5 * AutoMovieArchetypeUnits.INCH,
        0.5 * AutoMovieArchetypeUnits.INCH,
        BOARD_DIMENSIONS_CLARIDGE,
      ),
      tray: AutoMovieArchetypeBand.metres(
        1 * AutoMovieArchetypeUnits.INCH,
        1 * AutoMovieArchetypeUnits.INCH,
        BOARD_DIMENSIONS_CLARIDGE,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        5,
        60,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
    noticeBoard: {
      depth: AutoMovieArchetypeBand.metres(
        (11 / 16) * AutoMovieArchetypeUnits.INCH,
        (11 / 16) * AutoMovieArchetypeUnits.INCH,
        BOARD_DIMENSIONS_GHENT_059,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        4,
        15,
        AutoMovieArchetypeBand.TYPICAL_MASS,
        true,
      ),
    },
  };
}
