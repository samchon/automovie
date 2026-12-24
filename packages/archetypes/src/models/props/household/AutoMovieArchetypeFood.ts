import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { FOOD_BANDS } from "../../../internal/handheld-accessories/FOOD_BANDS";
import { FOOD_KNUCKLE } from "../../../internal/handheld-accessories/FOOD_KNUCKLE";
import { FOOD_MODELS } from "../../../internal/handheld-accessories/FOOD_MODELS";
import { FOOD_STALK } from "../../../internal/handheld-accessories/FOOD_STALK";
import { FOOD_UNITS } from "../../../internal/handheld-accessories/FOOD_UNITS";
import { createFoodArchetype } from "../../../internal/handheld-accessories/createFoodArchetype";

/** Constructs the food archetype from its recipe. */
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
   *   hands tear it: one holds the `-X` half at `hold`, the other draws the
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
    return createFoodArchetype(params, seed);
  }

  /** The kinds of food: a loaf of `bread`, an `apple` and a `drumstick`. */
  export type Kind = "bread" | "apple" | "drumstick";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    bread: true,
    apple: true,
    drumstick: true,
  });

  /** An apple's authored stalk, metres, unless the author states another. */
  export const STALK: Readonly<IStalk> = FOOD_STALK;

  /**
   * A drumstick's authored bare knuckle, metres.
   *
   * It also sizes the grip. `knuckleLength` and `knuckleDiameter` state another.
   */
  export const KNUCKLE: Readonly<IKnuckle> = FOOD_KNUCKLE;

  /**
   * The affordance ids:
   *
   * - `grip`: where the hand holds it; a loaf from above at its middle, an apple
   *   round it, a drumstick round its knuckle.
   * - `bite`: the place brought to the mouth.
   * - `hold`: a loaf's `-X` half from above, held while the other half is torn
   *   away.
   * - `tear`: a loaf's `+X` half from above, a slider drawing that half away
   *   along `+X`.
   */
  export type Affordance = "grip" | "bite" | "hold" | "tear";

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
  export interface IKindParams<K extends Kind> extends Partial<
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
    apple: "extraSmall" | "small" | "medium" | "large" | "specimen";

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
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = FOOD_BANDS;

  /** An apple stalk's size, the shape of `STALK`. */
  export interface IStalk {
    /** The apple stalk's radius, metres. */
    radius: number;

    /** The apple stalk's length, metres. */
    length: number;
  }

  /** A drumstick's bare knuckle, the shape of `KNUCKLE`. */
  export interface IKnuckle {
    /** The bare knuckle's length along the drumstick, metres. */
    length: number;

    /** The bare knuckle's diameter, metres. */
    diameter: number;
  }
}
