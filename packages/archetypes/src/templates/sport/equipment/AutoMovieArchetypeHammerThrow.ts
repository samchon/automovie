import { HAMMER_THROW_BANDS } from "../../../internal/templates/sport-equipment/HAMMER_THROW_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareHammerThrowPart } from "../../../internal/templates/sport-equipment/declareHammerThrowPart";

/** Declares the hammer of the hammer throw, a metal head on a wire. */
export namespace AutoMovieArchetypeHammerThrow {
  export type Kind = "men" | "women";
  export type Affordance = "grip" | "head";
  export type Dimension = Shape | "diameter" | "handleDiameter" | "handleWidth" | "wireDiameter";
  export type Shape = "length" | "mass" | "handleDepth" | "braceDiameter";
  export const REFERENCE = {
    men: { length: 1.215, mass: 7.26, handleDepth: 0.1, braceDiameter: 0.008, handleDiameter: 0.012, handleWidth: 0.11, wireDiameter: 0.003 },
    women: { length: 1.195, mass: 4, handleDepth: 0.1, braceDiameter: 0.008, handleDiameter: 0.012, handleWidth: 0.11, wireDiameter: 0.003 },
  } as const;
  export type Colored = "head" | "wire" | "handle";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#4a4d52", wire: "#8a8d91", handle: "#2c2f33" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", diameter: "m", handleDiameter: "m", handleWidth: "m", handleDepth: "m", braceDiameter: "m", wireDiameter: "m", mass: "kg",
  };

  export const BANDS: Readonly<Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>> = HAMMER_THROW_BANDS;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly kind?: Kind;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHammerThrowPart(params);
  }
  export const CHOICES = { kind: ["men", "women"] as const } as const;
}
