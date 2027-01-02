import { FOOD_MODELS } from "../../internal/templates/food/FOOD_MODELS";
import { FOOD_REFERENCE } from "../../internal/templates/food/FOOD_REFERENCE";
import { FOOD_SIZES } from "../../internal/templates/food/FOOD_SIZES";
import { FOOD_COLORS } from "../../internal/templates/food/FOOD_COLORS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFoodPart } from "../../internal/templates/food/declareFoodPart";

/** Declares food that a hand takes to the mouth: bread, apple or chicken drumstick. */
export namespace AutoMovieArchetypeFood {
  /** Food kinds. */
  export type Kind = "bread" | "apple" | "drumstick";
  /** Apple portion models. */
  export type AppleModel = "extraSmall" | "small" | "medium" | "large";
  /** Public affordances and controls. */
  export type Affordance = "grip" | "bite" | "supportGrip" | "tear";
  /** Food dimensions. */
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
  /** Coloured parts. */
  export type Colored = "bread" | "apple" | "stalk" | "drumstick" | "knuckle";
  /** Default colours. */
  export const COLORS: Readonly<Record<Colored, string>> = FOOD_COLORS;
  /** USDA apple portion models (inches converted to metres, kg). */
  export const MODELS: Readonly<{
    apple: Readonly<Record<AppleModel, Readonly<{ diameter: number; mass: number }>>>;
  }> = FOOD_MODELS;
  /** Estimated auxiliary sizes. */
  export const SIZES: Readonly<{
    bread: Readonly<Record<string, never>>;
    apple: Readonly<{ stalkLength: number; stalkDiameter: number }>;
    drumstick: Readonly<{ knuckleLength: number; knuckleDiameter: number }>;
  }> = FOOD_SIZES;
  /** Reference specimen sizes. */
  export const REFERENCE: Readonly<{
    bread: Readonly<{ length: number; width: number; height: number; tearTravel: number; mass: number }>;
    apple: Readonly<Record<string, never>>;
    drumstick: Readonly<{ length: number; diameter: number }>;
  }> = FOOD_REFERENCE;
  /** Choices. */
  export const CHOICES = { kind: ["bread", "apple", "drumstick"] as const } as const;
  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  /** Food part parameters. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly model?: AppleModel;
    readonly kg?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  /** Declare food lying on the origin. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFoodPart(params);
  }
}
