import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FOOD_BANDS } from "../../../internal/handheld-accessories/FOOD_BANDS";
import { FOOD_COLORS } from "../../../internal/handheld-accessories/FOOD_COLORS";
import { FOOD_MODELS } from "../../../internal/handheld-accessories/FOOD_MODELS";
import { FOOD_SIZES } from "../../../internal/handheld-accessories/FOOD_SIZES";
import { FOOD_UNITS } from "../../../internal/handheld-accessories/FOOD_UNITS";
import { createFoodArchetype } from "../../../internal/handheld-accessories/createFoodArchetype";
import { declareFoodPart } from "../../../internal/household-parts/declareFoodPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares food that a hand takes to the mouth. */
export namespace AutoMovieArchetypeFood {
  /**
   * Food a hand takes to the mouth: a loaf of bread, an apple or a chicken
   * drumstick.
   *
   * Each lies on the floor of its own space at rest, as it lies on a plate's
   * `top`. `grip` is where the hand holds it and `bite` the place that meets the
   * mouth:
   *
   * - A loaf lies along `X` in two halves that meet at its middle; the hand at
   *   `grip` holds it from above at its middle, and `bite` is its `-X` end. Two
   *   hands tear it: one holds the `-X` half at `supportGrip`, the other draws the
   *   `+X` half away along `+X` on the `tear` slider.
   * - An apple sits on its base with its stalk up; `grip` closes round it and
   *   `bite` is its side toward `+Z`, `+Y` the skin's outward normal.
   * - A drumstick lies along `X`, its meat toward `-X` and its bare knuckle
   *   toward `+X`; `grip` closes round the knuckle and `bite` is the meat's
   *   `-X` end.
   *
   * @param params Source location, kind, apple model or authored dimensions.
   * @param seed The seed that picks an apple's model when omitted.
   * @returns The food model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFood.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFood.Affordance,
    AutoMovieArchetypeFood.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createFoodArchetype(own, seed),
      detail,
      PROP_DETAILS.food,
    );
  }

  /** The kinds of food: a loaf of `bread`, an `apple` and a `drumstick`. */
  export type Kind = "bread" | "apple" | "drumstick";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    bread: true,
    apple: true,
    drumstick: true,
  });

  /**
   * The sizes each kind takes where its author states none: an apple's stalk and a
   * drumstick's bare knuckle, which also sizes the grip.
   */
  export const SIZES: Readonly<Record<Kind, Figures>> = FOOD_SIZES;

  /** What of food has a colour of its own. */
  export type Colored = keyof typeof FOOD_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = FOOD_COLORS;

  /**
   * The affordance ids:
   *
   * - `grip`: where the hand holds it; a loaf from above at its middle, an apple
   *   round it, a drumstick round its knuckle.
   * - `bite`: the place brought to the mouth.
   * - `supportGrip`: a loaf's `-X` half from above, held while the other half is torn
   *   away.
   * - `tear`: a loaf's `+X` half from above, a slider drawing that half away
   *   along `+X`.
   */
  export type Affordance = "grip" | "bite" | "supportGrip" | "tear";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`, `width`, `height`: a loaf's along `X`, across and up; `length`
   *   also a drumstick's along `X`.
   * - `diameter`: an apple's, or a drumstick's meat across.
   * - `tearTravel`: how far `tear` can draw a loaf's `+X` half from the other,
   *   which the production stages.
   * - `stalkLength`, `stalkDiameter`: an apple's stalk.
   * - `knuckleLength`, `knuckleDiameter`: a drumstick's bare knuckle.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "height"
    | "diameter"
    | "tearTravel"
    | "stalkLength"
    | "stalkDiameter"
    | "knuckleLength"
    | "knuckleDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FOOD_UNITS;

  /**
   * The parameters: source location, kind, and any authored dimensions.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends AutoMovieArchetypeDetail.IOptions, Partial<
    Record<Dimension, number>
  > {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Which food. */
    kind: K;

    /**
     * An apple's portion size, or `specimen` for the author's own `diameter` and
     * `mass`. Absent, the seed draws a portion, or the specimen where both are
     * stated.
     */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `food` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a loaf has no read models. */
    bread: never;

    /** USDA's extra small, small, medium and large apple portions, or the author's own. */
    apple: keyof typeof FOOD_MODELS.apple | "specimen";

    /** None: a drumstick has no read models. */
    drumstick: never;
  }

  /** USDA's extra small, small, medium and large apples, and the author's own. */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's models whole: USDA FoodData Central 171688,
   * Apples, raw, with skin, its portions 2 1/2, 2 3/4, 3 and 3 1/4 in across at
   * 101, 149, 182 and 223 g (https://api.nal.usda.gov/fdc/v1/food/171688).
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<Exclude<IKindModels[K], "specimen">, Figures>
    >;
  }> = FOOD_MODELS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = FOOD_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference specimen measurements for each food kind, for display and for
   * callers without measured food.
   */
  export const REFERENCE = {
    bread: {
      length: 0.3,
      width: 0.11,
      height: 0.08,
      tearTravel: 0.13,
      mass: 0.6,
    },
    apple: {},
    drumstick: {
      length: 0.12,
      diameter: 0.045,
    },
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes and mass of food. A size that its kind lacks is not read. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** A loaf of bread when absent. */
    readonly kind?: Kind;

    /** The apple whose sizes and mass its author leaves out; `medium` when absent. */
    readonly model?: Exclude<IKindModels["apple"], "specimen">;

    /**
     * Mass, kilograms. Absent, food of the read sizes has its own and any other weighs as
     * much as water of its size.
     */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare food lying on the origin.
   *
   * Each has `grip` and `bite`. A loaf lies along `X` in two halves with `supportGrip` on the
   * `-X` one; the control `tear` draws the other one with `tearGrip` along `+X`. A drumstick
   * lies along `X` with its bare knuckle toward `+X`.
   *
   * @param params What differs from the reference loaf.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFoodPart(params, { MODELS, REFERENCE, SIZES });
  }
}
