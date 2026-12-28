import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BLANKET_BUILD } from "../../../internal/blanket/BLANKET_BUILD";
import { BLANKET_COLORS } from "../../../internal/blanket/BLANKET_COLORS";
import { BLANKET_REFERENCE } from "../../../internal/blanket/BLANKET_REFERENCE";
import { BLANKET_UNITS } from "../../../internal/blanket/BLANKET_UNITS";
import { createBlanketArchetype } from "../../../internal/blanket/createBlanketArchetype";
import { declareBlanketPart } from "../../../internal/household-parts/declareBlanketPart";

/** Declares a throw, duvet or quilt lying flat. */
export namespace AutoMovieArchetypeBlanket {
  /**
   * Declare a blanket lying flat on the floor, its width along `X` and length
   * along `Z`, its top edge toward `-Z` and its left side toward `+X`.
   *
   * With a measured `sheet`, `panel` declares `yields` (`IAutoMovieModelYieldSheet`),
   * and the compiler reads the limp sheet from that declaration, its solid and
   * its areal mass. Without `sheet`, the panel is stiff.
   *
   * @param params Source location, required `kind`, optional scene ID and the
   *   authored measurements.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBlanket.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBlanket.Affordance,
    AutoMovieArchetypeBlanket.Dimension
  > {
    return createBlanketArchetype(params, seed);
  }

  /**
   * Contact places of a blanket:
   *
   * - `leftTopEdge`, `topEdge`, `rightTopEdge`: pinches on the top edge,
   *   to pull up, tuck in or throw off.
   * - `bottomEdge`, `bottomLeftCorner`, `bottomRightCorner`: pinches on the
   *   bottom edge.
   * - `centerDrape`: the flat of the top face, to lay over a body.
   * - `foldCenter`: the middle of the line the blanket is folded on, `fold` from
   *   the top edge; present only with `fold`.
   */
  export type Affordance =
    | "leftTopEdge"
    | "topEdge"
    | "rightTopEdge"
    | "bottomEdge"
    | "bottomLeftCorner"
    | "bottomRightCorner"
    | "centerDrape"
    | "foldCenter";

  /**
   * Measurements in metres except `arealMass` in kilograms per square metre:
   * `width` across X, `length` along Z and lofted `thickness`.
   */
  export type Size = "width" | "length" | "thickness" | "arealMass";

  /** The measurements and `fold`, the fold's line from the top edge, metres. */
  export type Dimension = Size | "fold";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BLANKET_UNITS;

  /** Source location, kind and the authored measurements. */
  export interface IParams extends Record<Size, number> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which blanket is declared. */
    kind: Kind;

    /** Scene object ID, defaulting to `blanket`. */
    id?: string;

    /**
     * Where the blanket is folded, metres from its top edge. It adds
     * `foldCenter`.
     */
    fold?: number;

    /**
     * What was measured of the textile, its warp along the length. With it the
     * blanket is a limp sheet that hangs, folds and lies on what is below it;
     * without it, a stiff panel. A filled one that is thicker than its bends are
     * wide stays stiff, and a warning says so.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The roundness of its edges, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** Colour of the textile, as `#rrggbb`, instead of its kind's of {@link COLORS}. */
    color?: string;
  }

  /** How a blanket's edges round off, as shares of its thickness, and where it is folded. */
  export interface IBuild {
    /** The height of the upright edge between its two rounded faces. */
    edge: number;

    /** The middle of the rounding: the height there and its inset from the edge. */
    shoulder: {
      height: number;
      inset: number;
    };

    /** How far in from the edge the faces become flat. */
    flat: number;

    /** Depth of the band at `foldCenter` that a hand lays flat, of the length. */
    foldBand: number;
  }

  /** The edges a blanket has where the author states none. */
  export const BUILD: Readonly<IBuild> = BLANKET_BUILD;

  /** Each kind's colour, authored, where {@link IParams.color} is absent. */
  export const COLORS: Readonly<Record<Kind, string>> = BLANKET_COLORS;

  /**
   * The blanket kinds:
   *
   * - `throw`: a sofa throw.
   * - `duvet`: a filled bed duvet.
   * - `quilt`: a stitched quilt.
   */
  export type Kind = "throw" | "duvet" | "quilt";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    throw: true,
    duvet: true,
    quilt: true,
  });

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { throw: {}, duvet: {}, quilt: {} };

  /**
   * One layout for each kind for display and for callers without a measured
   * product. Its sizes are estimates that an author can state over. Pass it, or
   * your own, to {@link create}.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Size, number>>>
  > = BLANKET_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A size of a part in metres or kg/m², or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a blanket is made of as a part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, PartMeasure>>> {
    /** Which blanket of {@link REFERENCE} it is; `throw` when absent. */
    readonly kind?: Kind;

    /** What was measured of the textile, its warp along the length; absent, the blanket lies stiff. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The roundness of its edges, over {@link BUILD}. */
    readonly build?: Partial<IBuild>;

    /** Colour of the textile, as `#rrggbb`, instead of its kind's of {@link COLORS}. */
    readonly color?: string;
  }

  /**
   * Declare a blanket lying flat on the origin, its width along `X` and its top edge toward `-Z`.
   *
   * It has edge and corner pinches (`leftTopEdge`, `topEdge`, `rightTopEdge`, `bottomEdge`,
   * `bottomLeftCorner`, `bottomRightCorner`), `centerDrape`, and `foldCenter` when `fold` is stated.
   *
   * @param params The kind and what differs from its {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBlanketPart(params, REFERENCE, BUILD, COLORS);
  }
}
