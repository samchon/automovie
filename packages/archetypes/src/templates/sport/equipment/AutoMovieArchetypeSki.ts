import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSkiPart } from "../../../internal/templates/sport-equipment/declareSkiPart";
/** A ski. */
export namespace AutoMovieArchetypeSki {
  export type Shape = "width" | "sidecut" | "tipWidth" | "tailWidth" | "camber" | "rise" | "heelLift" | "toeLift";
  export type Dimension = Shape | "length" | "thickness" | "mass" | "flex";
  export type Affordance = "leftEdge" | "rest" | "rightEdge" | "stance" | `binding${number}`;
  export type Length = "160" | "170" | "180";
  export const LENGTHS: Readonly<Record<Length, Readonly<Record<"length", number>>>> = { "160": { length: 1.6 }, "170": { length: 1.7 }, "180": { length: 1.8 } };
  export const REFERENCE = { width: 0.09, sidecut: 0.015, tipWidth: 0.12, tailWidth: 0.11, camber: 0.01, rise: 0.03, heelLift: 0.02, toeLift: 0.05 } as const;
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "">> = { length: "m", thickness: "m", mass: "kg", flex: "", width: "m", sidecut: "m", tipWidth: "m", tailWidth: "m", camber: "m", rise: "m", heelLift: "m", toeLift: "m" };
  export const COLORS: Readonly<Record<"ski" | "binding", string>> = { ski: "#d6202b", binding: "#25282d" };
  export const BANDS: Readonly<Partial<Record<"thickness", import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export const CHOICES = { size: ["160", "170", "180"] as const } as const;
  export interface IPartParams extends Readonly<Partial<Record<Shape | "length" | "thickness" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly size?: Length; readonly colors?: Readonly<Partial<Record<"ski" | "binding", string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSkiPart(params); }
}
