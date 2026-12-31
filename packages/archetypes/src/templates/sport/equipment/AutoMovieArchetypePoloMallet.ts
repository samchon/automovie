import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declarePoloMalletPart } from "../../../internal/templates/sport-equipment/declarePoloMalletPart";

/** The mallet a polo player strikes the ball with from the saddle. */
export namespace AutoMovieArchetypePoloMallet {
  export type Affordance = "grip" | "sling" | "head" | "face" | `whip${number}`;
  export type Dimension = "length" | "headLength" | "headDiameter" | "headLean" | "caneDiameter" | "gripLength" | "gripDiameter" | "slingHeight" | "slingDiameter" | "mass";
  export type Colored = "head" | "cane" | "grip" | "sling";
  export const COLORS: Readonly<Record<Colored, string>> = { head: "#d9c7a0", cane: "#c8a86b", grip: "#2b2622", sling: "#4a3b2a" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { length: "m", headLength: "m", headDiameter: "m", headLean: "degrees", caneDiameter: "m", gripLength: "m", gripDiameter: "m", slingHeight: "m", slingDiameter: "m", mass: "kg" };
  export const REFERENCE = { headDensity: 1.2, caneDiameter: 0.014, gripLength: 0.2, slingHeight: 0.12, length: 1.2192, headLength: 0.21, headDiameter: 0.045, gripDiameter: 0.025, slingDiameter: 0.008, mass: 0.45 } as const;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg" | "headKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly whip?: { readonly length: IAutoMovieModelDeclaration.IExpression<string>; readonly turn: IAutoMovieModelDeclaration.IExpression<string>; readonly links?: number };
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declarePoloMalletPart(params); }
}
