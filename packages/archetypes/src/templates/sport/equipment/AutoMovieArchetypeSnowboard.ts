import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSnowboardPart } from "../../../internal/templates/sport-equipment/declareSnowboardPart";
/** A snowboard. */
export namespace AutoMovieArchetypeSnowboard {
  export type Shape = "width" | "hip" | "tip" | "rise" | "camber";
  export type Dimension = Shape | "length" | "thickness" | "mass" | "stanceWidth";
  export type Affordance = "frontBinding" | "leftEdge" | "rearBinding" | "rightEdge" | "top";
  export const COLORS: Readonly<Record<"deck" | "pads" | "straps", string>> = { deck: "#35999e", pads: "#25384a", straps: "#1c2a37" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { width: "m", hip: "m", tip: "m", rise: "m", camber: "m", length: "m", thickness: "m", mass: "kg", stanceWidth: "m" };
  export const REFERENCE = { length: 1.55, width: 0.25, thickness: 0.01, mass: 3, hip: 0.25, tip: 0.28, rise: 0.03, camber: 0.01, stanceWidth: 0.52 } as const;
  export interface IPartParams extends Readonly<Partial<Record<Shape | "length" | "thickness" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly goofy?: boolean; readonly colors?: Readonly<Partial<Record<"deck" | "pads" | "straps", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSnowboardPart(params); }
}
