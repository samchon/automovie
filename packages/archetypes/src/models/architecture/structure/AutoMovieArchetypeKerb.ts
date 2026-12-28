import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareKerbPart } from "../../../internal/architecture-parts/declareKerbPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { KERB_BANDS } from "../../../internal/street-fixtures/KERB_BANDS";
import { KERB_FORMS } from "../../../internal/street-fixtures/KERB_FORMS";
import { KERB_UNITS } from "../../../internal/street-fixtures/KERB_UNITS";
import { createKerb } from "../../../internal/street-fixtures/createKerb";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a road's kerb, or a single step on its own. */
export namespace AutoMovieArchetypeKerb {
  /**
   * The kinds:
   *
   * - `kerb`: a road kerb unit, its upstand the step's height.
   * - `step`: a single free-standing step, its riser the step's height.
   */
  export type Kind = "kerb" | "step";

  /** What a block is by its traits, whose name is the model's and its part's. */
  export interface IForm {
    /** What it is called. */
    readonly name: string;

    /**
     * Whether a part of it stands in the ground. It then has a `unitHeight`, its whole
     * height, beside the `height` that is seen.
     */
    readonly bedded: boolean;

    /** Its color; that of concrete when absent. */
    readonly color?: string;
  }

  /** The traits of each kind, for an author who changes one of them. */
  export const FORMS: Readonly<Record<Kind, Readonly<IForm>>> = KERB_FORMS;

  /**
   * The affordance ids:
   *
   * - `top`: the top face, facing up.
   * - `edge`: the top's front edge along `+X`, `+Z` out of the face below.
   */
  export type Affordance = "top" | "edge";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the ground, a kerb's upstand or a step's riser.
   * - `unitHeight`: a kerb's whole height, its bedded part included.
   * - `depth`: the block front to back, a kerb's width or a step's tread.
   * - `length`: along `X`.
   * - `batterWidth`, `batterHeight`: how far a battered front leans back at the
   *   top, and how far below the top it begins.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "unitHeight"
    | "depth"
    | "length"
    | "batterWidth"
    | "batterHeight"
    | "mass";

  /**
   * The parameters: a kind, or the traits of a block of the author's own, and its
   * dimensions.
   */
  export type IParams = IKindParams | IFormedParams;

  /** A named block, whose published figures stand where its author states none. */
  export interface IKindParams extends ISharedParams {
    /** Which one. */
    kind: Kind;

    /** A named block has the traits of its kind. */
    form?: never;
  }

  /** A block of the author's own traits, who states each of its dimensions. */
  export interface IFormedParams extends ISharedParams {
    /** Its traits. */
    form: IForm;

    /** Traits stand in place of a kind. */
    kind?: never;
  }

  /**
   * A single raised step a foot goes up or over: a road kerb or a free-standing
   * step.
   *
   * The kerb extends below the road by what its whole height leaves over its
   * upstand. The block is centred on `X` with its back face at the origin's
   * `Z` and its front face toward `+Z`, the side it is approached from, its top
   * at the drawn height. `top` is the top face, facing up, where a foot lands;
   * `edge` the top's front edge, along `+X` with `+Y` up and `+Z` out of the
   * face below, which a foot clears going up or a stepping-over act clears
   * going across.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeKerb.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKerb.Affordance,
    AutoMovieArchetypeKerb.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(createKerb(own, seed), detail, FIXTURE_DETAILS.kerb);
  }

  /**
   * What every block states. The two batter dimensions go together. Without them the
   * front is upright: the read kerb is a half battered one, but its sheet gives only
   * the outside sizes. Only a bedded block has a `unitHeight`.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;

    /** Its color in place of its form's, as `#rrggbb`. */
    color?: string;

    /** The model's id, unique in a scene; its name when absent. */
    id?: string;
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    kerb: true,
    step: true,
  });

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = KERB_UNITS;

  /** The published range of each dimension the author leaves out, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = KERB_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    kerb: {},
    step: { length: 1, mass: 60 },
  } as const;

  /** Parameters for declaring a kerb or free-standing step as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Kind of block (`"kerb"` or `"step"`). Defaults to `"kerb"` when `form` is absent. */
    readonly kind?: Kind;

    /** Custom block traits in place of a named `kind`. */
    readonly form?: IForm;

    /** Flat sRGB color in place of the form default, `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare a road kerb or single step as a reusable part exposing `top` and `edge` sites.
   * Supports `detail: "low"` and `detail: "high"` (chamfered concrete finish on unbattered blocks) on its use.
   */
  export function part(params: IPartParams = { kind: "kerb" }): IAutoMoviePartAssembly {
    return declareKerbPart(params);
  }
}
