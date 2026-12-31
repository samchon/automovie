import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareTransitionRackPart } from "../../../internal/templates/sport-equipment/declareTransitionRackPart";

/** The rack of a triathlon's transition area, where bicycles hang by the saddle. */
export namespace AutoMovieArchetypeTransitionRack {
  export type Affordance = "bar";
  export type Dimension = "length" | "height" | "barDiameter" | "legDiameter" | "spread" | "mass";
  export type Colored = "frame";
  export const COLORS: Readonly<Record<Colored, string>> = { frame: "#9aa1a6" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = { length: "m", height: "m", barDiameter: "m", legDiameter: "m", spread: "m", mass: "kg" };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = { spread: 0.25, mass: 15, length: 1.5, height: 0.8, barDiameter: 0.05 };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly { return declareTransitionRackPart(params); }
}
