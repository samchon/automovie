import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareKendoMenPart } from "../../../internal/templates/sport-equipment/declareKendoMenPart";
/** A kendo men helmet. */
export namespace AutoMovieArchetypeKendoMen {
  export type Affordance = "men" | "tsuki" | "wear" | "throat";
  export type Dimension = "width" | "height" | "depth" | "bars" | "padThickness" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = { width: "m", height: "m", depth: "m", bars: "", padThickness: "m", mass: "kg" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { width: 0.24, height: 0.3, depth: 0.26, bars: 6, padThickness: 0.02, mass: 1.2 };
  export const COLORS: Readonly<Record<"grille" | "pad", string>> = { grille: "#a7abb0", pad: "#27304a" };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "bars"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly bars?: number; readonly pressed?: unknown; readonly colors?: Readonly<Partial<Record<"grille" | "pad", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareKendoMenPart(params); }
}
