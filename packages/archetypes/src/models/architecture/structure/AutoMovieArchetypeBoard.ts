import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BOARD_BANDS } from "../../../internal/mounted-fixtures/BOARD_BANDS";
import { BOARD_FORMS } from "../../../internal/mounted-fixtures/BOARD_FORMS";
import { BOARD_SIZES } from "../../../internal/mounted-fixtures/BOARD_SIZES";
import { BOARD_UNITS } from "../../../internal/mounted-fixtures/BOARD_UNITS";
import { createBoardArchetype } from "../../../internal/mounted-fixtures/createBoardArchetype";

/** Declares a whiteboard, a blackboard or a notice board on a wall. */
export namespace AutoMovieArchetypeBoard {
  /**
   * A wall board: a whiteboard, a blackboard or a cork notice board.
   *
   * The board is one of its maker's standard sizes, given or drawn from the
   * seed, or a `specimen` the author measures. It hangs in the `XY` plane with
   * the wall at `z = 0` behind it and its face toward `+Z`, its bottom edge at
   * `mount`: a published whiteboard at the classroom standard's height, the
   * others where the author hangs them. `face` is the writing or pinning face,
   * its `+Y` out of the board; a whiteboard's or blackboard's `top` is its
   * tray's front edge along its foot, a ledge a marker or chalk rests on.
   *
   * @param params The kind, its size and any dimension the author fixes.
   * @param seed The seed that draws the size when it is not given and every
   *   dimension left free inside its band. Without a seed, a size or dimension
   *   left free is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBoard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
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
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    whiteboard: true,
    blackboard: true,
    noticeBoard: true,
  });

  /** What a board is by its traits. */
  export interface IForm {
    /** What it is called, which is the model's name. */
    readonly name: string;

    /** The color of its face. */
    readonly color: string;

    /**
     * Whether a tray runs along its foot. It then has a `tray` and a
     * `trayHeight`, and the `top` a thing rests on.
     */
    readonly tray: boolean;
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = BOARD_FORMS;

  /** The parts that have a color of their own. */
  export type Colored = "board" | "tray";

  /**
   * The affordance ids:
   *
   * - `face`: the writing or pinning face.
   * - `top`: a whiteboard's or blackboard's tray front edge, a ledge along `X`.
   */
  export type Affordance = "face" | "top";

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
   * Each kind's standard sizes with the height and width each gives, metres.
   */
  export const SIZES: Readonly<{
    [K in Kind]: Readonly<
      Partial<
        Record<IKindSizes[K], Readonly<Partial<Record<Dimension, number>>>>
      >
    >;
  }> = BOARD_SIZES;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`: the board, its standard size's.
   * - `depth`: its frame off the wall.
   * - `tray`: a tray's projection from the wall; `trayHeight`: its front's
   *   height, 0.02 when absent.
   * - `mount`: the bottom edge above the floor.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "tray"
    | "trayHeight"
    | "mount"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BOARD_UNITS;

  /**
   * The parameters: a named board with any free dimension fixed to a value inside
   * its band, or one of the author's own traits.
   */
  export type IParams = { [K in Kind]: IKindParams<K> }[Kind] | IFormedParams;

  /** A board of the author's own traits, who states each of its sizes. */
  export interface IFormedParams extends ISharedParams {
    /** Its traits. */
    form: IForm;

    /** Traits stand in place of a kind. */
    kind?: never;

    /** No maker gives the sizes of a board of the author's own. */
    source?: never;

    /** Only a named board has standard sizes. */
    size?: never;
  }

  /** What every board states. */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; its kind or its name when absent. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Where a board takes its sizes from: `published` is its maker's catalogue and
   * `specimen` the author's own measures.
   */
  export type Source = "published" | "specimen";

  /**
   * One kind's parameters. A published board takes its width and height from its
   * `size` and reports other ones; a specimen states every dimension and takes
   * no `size`.
   */
  export interface IKindParams<K extends Kind> extends ISharedParams {
    /** Which board. */
    kind: K;

    /** A named board has the traits of its kind. */
    form?: never;

    /** Whose sizes the board has, `published` when absent. */
    source?: Source;

    /** One of the kind's standard sizes; drawn from the seed when absent. */
    size?: IKindSizes[K];
  }

  /** The published figure of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = BOARD_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
