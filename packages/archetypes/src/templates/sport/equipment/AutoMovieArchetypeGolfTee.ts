import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareGolfTeePart } from "../../../internal/templates/sport-equipment/declareGolfTeePart";

/** A golf tee planted in the turf. */
export namespace AutoMovieArchetypeGolfTee {
  export type Shape = "stem" | "head" | "seat" | "lip" | "lipWidth" | "flare" | "point";
  export type Dimension = Shape | "height" | "buried" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    height: "m", buried: "m", stem: "m", head: "m", seat: "m", lip: "m", lipWidth: "m", flare: "m", point: "m", mass: "kg",
  };
  export const REFERENCE = {
    stem: 0.0018, head: 0.0055, seat: 0.003, lip: 0.00045, lipWidth: 0.0004, flare: 0.003, point: 0.0004, density: 600, height: 0.015,
  } as const;
  export type Colored = "tee";
  export const COLORS: Readonly<Record<Colored, string>> = { tee: "#dca96c" };
  export interface IPartParams extends Readonly<Partial<Record<Shape | "height" | "buried", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly densityKgPerM3?: number;
    readonly material?: string;
    readonly color?: string;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGolfTeePart(params);
  }
}
