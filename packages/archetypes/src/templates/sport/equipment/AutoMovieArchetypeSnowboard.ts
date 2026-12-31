import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareSnowboardPart } from "../../../internal/templates/sport-equipment/declareSnowboardPart";

/** A snowboard with its bindings: a waisted deck, two pads, highbacks and straps. */
export namespace AutoMovieArchetypeSnowboard {
  export type Shape = "length" | "waist" | "stance" | "endLength" | "padHeight" | "padDepth" | "instep" | "strapWidth" | "strapThickness" | "backHeight" | "backThickness" | "opening";
  export type Dimension = Shape | "hip" | "tip" | "thickness" | "rise" | "mass" | "flex";
  export type Affordance = "top" | "leftEdge" | "rightEdge" | "frontBinding" | "rearBinding" | "frontStrap" | "rearStrap" | "frontBuckle" | "rearBuckle";
  export type Colored = "deck" | "pads" | "straps";
  export const COLORS: Readonly<Record<Colored, string>> = { deck: "#35999e", pads: "#25384a", straps: "#1c2a37" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", waist: "m", stance: "m", endLength: "m", padHeight: "m", padDepth: "m", instep: "m", strapWidth: "m", strapThickness: "m", backHeight: "m", backThickness: "m", opening: "degrees", hip: "m", tip: "m", thickness: "m", rise: "m", mass: "kg", flex: "m",
  };
  export const REFERENCE = {
    length: 1.54, waist: 0.25, stance: 0.53, endLength: 0.2, padHeight: 0.015, padDepth: 0.13, instep: 0.13, strapWidth: 0.05, strapThickness: 0.006, backHeight: 0.24, backThickness: 0.01, opening: 120, hip: 0.29, tip: 0.17, thickness: 0.012, rise: 0.046, mass: 3,
  } as const;
  export interface IPartParams extends Readonly<Partial<Record<Shape | "hip" | "tip" | "thickness" | "rise" | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly goofy?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareSnowboardPart(params); }
}
