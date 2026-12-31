import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareKendoKotePart } from "../../../internal/templates/sport-equipment/declareKendoKotePart";
/** A kendo kote gauntlet. */
export namespace AutoMovieArchetypeKendoKote {
  export type Affordance = "kote" | "wear" | "wrist";
  export type Dimension = "width" | "height" | "depth" | "cuffLength" | "thumbDiameter" | "thumbLength" | "thumbSpread" | "padThickness" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = { width: "m", height: "m", depth: "m", cuffLength: "m", thumbDiameter: "m", thumbLength: "m", thumbSpread: "degrees", padThickness: "m", mass: "kg" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { width: 0.13, height: 0.3, depth: 0.1, cuffLength: 0.15, thumbDiameter: 0.035, thumbLength: 0.08, thumbSpread: 30, padThickness: 0.015, mass: 0.25 };
  export const COLORS: Readonly<Record<"cuff" | "pad", string>> = { cuff: "#6d4b2f", pad: "#27304a" };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly hand?: "left" | "right"; readonly pressed?: unknown; readonly colors?: Readonly<Partial<Record<"cuff" | "pad", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareKendoKotePart(params); }
}
