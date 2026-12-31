import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareFieldHockeyStickPart } from "../../../internal/templates/sport-equipment/declareFieldHockeyStickPart";

/** Declares a field hockey stick. */
export namespace AutoMovieArchetypeFieldHockeyStick {
  export type Dimension = "length" | "head" | "toeLength" | "width" | "depth" | "edge" | "ridge" | "handleDiameter" | "gripLength" | "mass" | "across" | "gauge";
  export type Affordance = "blade" | "grip";
  export type Colored = "grip" | "stick";
  export const COLORS: Readonly<Record<Colored, string>> = { grip: "#1d1d1d", stick: "#2b5797" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", head: "m", toeLength: "m", width: "m", depth: "m", edge: "m", ridge: "m", handleDiameter: "m", gripLength: "m", mass: "kg", across: "m", gauge: "m",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 1.05, head: 0.15, toeLength: 0.1, width: 0.046, depth: 0.03, edge: 0.015, ridge: 0.023, handleDiameter: 0.03, gripLength: 0.3, mass: 0.5,
  };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "across" | "gauge"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFieldHockeyStickPart(params);
  }
}
