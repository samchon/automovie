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
  export const COLORS: Readonly<Record<Colored, string>> = {
    bread: "#c98f4e",
    apple: "#b8322a",
    stalk: "#5a3d22",
    drumstick: "#b5703a",
    knuckle: "#ece3d0",
  };
  /** USDA apple portion models (inches converted to metres, kg). */
  export const MODELS: Readonly<{
    apple: Readonly<Record<AppleModel, Readonly<{ diameter: number; mass: number }>>>;
  }> = {
    apple: {
      extraSmall: { diameter: 2.5 * 0.0254, mass: 0.101 },
      small: { diameter: 2.75 * 0.0254, mass: 0.149 },
      medium: { diameter: 3 * 0.0254, mass: 0.182 },
      large: { diameter: 3.25 * 0.0254, mass: 0.223 },
    },
  };
  /** Estimated auxiliary sizes. */
  export const SIZES: Readonly<{
    bread: Readonly<Record<string, never>>;
    apple: Readonly<{ stalkLength: number; stalkDiameter: number }>;
    drumstick: Readonly<{ knuckleLength: number; knuckleDiameter: number }>;
  }> = {
    bread: {},
    apple: { stalkLength: 0.015, stalkDiameter: 0.004 },
    drumstick: { knuckleLength: 0.03, knuckleDiameter: 0.015 },
  };
  /** Reference specimen sizes. */
  export const REFERENCE: Readonly<{
    bread: Readonly<{ length: number; width: number; height: number; tearTravel: number; mass: number }>;
    apple: Readonly<Record<string, never>>;
    drumstick: Readonly<{ length: number; diameter: number }>;
  }> = {
    bread: { length: 0.3, width: 0.11, height: 0.08, tearTravel: 0.13, mass: 0.6 },
    apple: {},
    drumstick: { length: 0.12, diameter: 0.045 },
  };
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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFoodPart(params, REFERENCE, SIZES, MODELS, COLORS);
  }
}
