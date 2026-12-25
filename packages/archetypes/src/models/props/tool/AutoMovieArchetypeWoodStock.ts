import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { WOOD_STOCK_COLORS } from "../../../internal/wood-stock/WOOD_STOCK_COLORS";
import { WOOD_STOCK_REFERENCE } from "../../../internal/wood-stock/WOOD_STOCK_REFERENCE";
import { WOOD_STOCK_UNITS } from "../../../internal/wood-stock/WOOD_STOCK_UNITS";
import { createBoard } from "../../../internal/wood-stock/createBoard";
import { createSawhorse } from "../../../internal/wood-stock/createSawhorse";

/** Declares the wood a carpenter works on: a board and the sawhorse under it. */
export namespace AutoMovieArchetypeWoodStock {
  /**
   * Declare a board or a sawhorse chosen by `kind`, standing on the floor at the
   * origin with its length along X.
   *
   * The board is measured from its `+X` end: the tape's hook catches there, the
   * line to cut lies `cut` in from it, and the holding hand `hold` in from it.
   * Either place is absent where its distance is left out. The line is a place,
   * not a drawn mark. On it the board is two pieces, `board` and `offcut`, held
   * together by the joint `cut`, which does not move; what cuts there parts them.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWoodStock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWoodStock.Affordance,
    AutoMovieArchetypeWoodStock.Dimension
  > {
    return params.kind === "board"
      ? createBoard(params, seed)
      : createSawhorse(params, seed);
  }

  /** A plank to measure, mark, saw and sand, or a sawhorse that carries it. */
  export type Kind = "board" | "sawhorse";

  /**
   * Places:
   *
   * - `top`: the upper face of either, facing `+Y`.
   * - `measureEnd`: the board's end at `+X`, facing out, where a tape hooks on.
   * - `farEnd`: the board's end at `-X`, facing out.
   * - `cutLine`: the middle of the line to cut on the board's top, its `+X` along
   *   the line.
   * - `cut`: what holds the two pieces together on that line.
   * - `grip`: where the free hand presses the board's top down.
   * - `edge`: the board's long edge on the `+Z` side, from the far end to the line
   *   or to the measured end, pinched to carry it.
   * - `beamGrip`: a sawhorse's whole beam, gripped from above.
   */
  export type Affordance =
    | "top"
    | "measureEnd"
    | "farEnd"
    | "cutLine"
    | "cut"
    | "grip"
    | "edge"
    | "beamGrip";

  /**
   * Measurements of the board: `cut` and `hold` are the places of the line and of
   * the holding hand in from the measured end.
   */
  export type BoardDimension =
    | "length"
    | "width"
    | "thickness"
    | "cut"
    | "hold"
    | "mass";

  /**
   * Measurements of the sawhorse: `height` of the beam's top, its `length`,
   * `width` and `beamDepth`, the `spread` between the feet of one pair and the
   * legs' `legDiameter`. Those of {@link Lesser} follow an estimated share
   * where they are left out.
   */
  export type SawhorseDimension =
    | "height"
    | "length"
    | "width"
    | "beamDepth"
    | "spread"
    | "legDiameter"
    | "mass"
    | Lesser;

  /**
   * The sawhorse's sizes an author may leave to a share of the greater ones:
   * `legSpan` between the two pairs of legs along the beam, `rungRise` of a
   * pair's rung from the feet along the leg, and `rungDiameter`.
   */
  export type Lesser = "legSpan" | "rungRise" | "rungDiameter";

  /** The sawhorse's measurements, the lesser ones optional. */
  export type ISawhorseMeasures = Readonly<
    Record<Exclude<SawhorseDimension, Lesser>, number> &
      Partial<Record<Lesser, number>>
  >;

  /** Every measurement of either kind. */
  export type Dimension = BoardDimension | SawhorseDimension;

  /** Source location, optional scene ID and board measurements. */
  export interface IBoardParams
    extends
      Record<Exclude<BoardDimension, "cut" | "hold">, number>,
      Partial<Record<"cut" | "hold", number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the board. */
    kind: "board";

    /** Scene object ID, defaulting to `board`. */
    id?: string;

    /** Color of the wood, as `#rrggbb`; a pale brown when absent. */
    color?: string;
  }

  /** Source location, optional scene ID and sawhorse measurements. */
  export interface ISawhorseParams extends ISawhorseMeasures {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the sawhorse. */
    kind: "sawhorse";

    /** Scene object ID, defaulting to `sawhorse`. */
    id?: string;

    /** Color of the wood, as `#rrggbb`; a pale brown when absent. */
    color?: string;
  }

  /** Parameters of either kind. */
  export type IParams = IBoardParams | ISawhorseParams;

  /** The authored color of each kind's wood. */
  export const COLORS: Readonly<Record<Kind, string>> = WOOD_STOCK_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WOOD_STOCK_UNITS;

  /**
   * One layout for each kind. Its sizes are estimates that an author can state
   * over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    board: Readonly<Record<BoardDimension, number>>;
    sawhorse: ISawhorseMeasures;
  }> = WOOD_STOCK_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      board: true,
      sawhorse: true,
    }),
  } as const;
}
