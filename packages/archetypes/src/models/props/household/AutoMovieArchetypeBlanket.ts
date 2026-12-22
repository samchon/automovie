import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BLANKET_REFERENCE } from "../../../internal/blanket/BLANKET_REFERENCE";
import { BLANKET_UNITS } from "../../../internal/blanket/BLANKET_UNITS";
import { createBlanketArchetype } from "../../../internal/blanket/createBlanketArchetype";

/** Declares a throw, duvet or quilt lying flat. */
export namespace AutoMovieArchetypeBlanket {
  /**
   * Declare a blanket lying flat on the floor, its width along `X` and length
   * along `Z`, its top edge toward `-Z` and its left side toward `+X`.
   *
   * The declaration holds the flat rest form. The textile law of a performance
   * folds and drapes it: it reads the part `panel` and the dimensions `width`,
   * `length`, `thickness` and `arealMass`, and the performance states the
   * stiffness, the particles and what holds them.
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
   * - `topEdgeLeft`, `topEdgeCenter`, `topEdgeRight`: pinches on the top edge,
   *   to pull up, tuck in or throw off.
   * - `bottomEdge`, `bottomLeftCorner`, `bottomRightCorner`: pinches on the
   *   bottom edge.
   * - `centerDrape`: the middle of the top face, to lay over a body.
   * - `foldCenter`: the middle of a turned-down fold, a quarter length from
   *   the top edge.
   */
  export type Affordance =
    | "topEdgeLeft"
    | "topEdgeCenter"
    | "topEdgeRight"
    | "bottomEdge"
    | "bottomLeftCorner"
    | "bottomRightCorner"
    | "centerDrape"
    | "foldCenter";

  /**
   * Measurements in metres except `arealMass` in kilograms per square metre:
   * `width` across X, `length` along Z and lofted `thickness`.
   */
  export type Dimension = "width" | "length" | "thickness" | "arealMass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BLANKET_UNITS;

  /** Source location, kind and the authored measurements. */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which blanket is declared. */
    kind: Kind;

    /** Scene object ID, defaulting to `blanket`. */
    id?: string;
  }

  /**
   * The blanket kinds:
   *
   * - `throw`: a sofa throw.
   * - `duvet`: a filled bed duvet.
   * - `quilt`: a stitched quilt.
   */
  export type Kind = "throw" | "duvet" | "quilt";

  /** Lists the kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = ["throw", "duvet", "quilt"];

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { throw: {}, duvet: {}, quilt: {} };

  /**
   * One authored layout for each kind for display and for callers without a
   * measured product. No product was measured for it. Pass it, or your own, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Dimension, number>>>
  > = BLANKET_REFERENCE;
}
