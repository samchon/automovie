import { DISCUS_BANDS } from "../../../internal/templates/sport-equipment/DISCUS_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareDiscusPart } from "../../../internal/templates/sport-equipment/declareDiscusPart";

/** Declares a discus for competition. */
export namespace AutoMovieArchetypeDiscus {
  export type Kind = "men" | "women";
  export type Affordance = "grip" | "edge";
  export type Dimension = Shape | "diameter" | "thickness" | "flat" | "rim";
  export type Shape = "mass" | "hook" | "rimDensity";
  export const REFERENCE: Readonly<Record<Kind, Readonly<Record<Shape, number>>>> = {
    men: { mass: 2, hook: 0.09, rimDensity: 3 },
    women: { mass: 1, hook: 0.09, rimDensity: 3 },
  };
  export type Colored = "disc" | "rim";
  export const COLORS: Readonly<Record<Colored, string>> = { disc: "#8a8d91", rim: "#c3c7cc" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = {
    diameter: "m", thickness: "m", flat: "m", rim: "m", hook: "m", rimDensity: "", mass: "kg",
  };

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = DISCUS_BANDS;
  export interface IPartParams extends Readonly<Partial<Record<"diameter" | "thickness" | "flat" | "rim" | "hook" | "rimDensity" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDiscusPart(params);
  }
  export const CHOICES = { kind: ["men", "women"] as const } as const;
}
