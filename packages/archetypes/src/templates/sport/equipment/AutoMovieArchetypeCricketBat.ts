import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareCricketBatPart } from "../../../internal/templates/sport-equipment/declareCricketBatPart";

/** Declares a cricket bat. */
export namespace AutoMovieArchetypeCricketBat {
  export type Dimension = "length" | "head" | "width" | "depth" | "edge" | "ridge" | "handleDiameter" | "swell" | "toeDepth" | "shoulder" | "shoulderDepth" | "camber" | "crown" | "bow" | "mass";
  export type Affordance = "blade" | "grip";
  export type Colored = "blade" | "handle";
  export const COLORS: Readonly<Record<Colored, string>> = { blade: "#e8d3a1", handle: "#1d1d1d" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", head: "m", width: "m", depth: "m", edge: "m", ridge: "m", handleDiameter: "m", swell: "m", toeDepth: "m", shoulder: "m", shoulderDepth: "m", camber: "m", crown: "m", bow: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 0.9652, width: 0.108, depth: 0.035, edge: 0.0175, ridge: 0.0162, handleDiameter: 0.035, swell: 0.2, toeDepth: 0.025, shoulder: 0.12, shoulderDepth: 0.025, camber: 0.01, crown: 0.054, bow: 0.012, mass: 1.1,
  };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCricketBatPart(params);
  }
}
