import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareIceHockeyStickPart } from "../../../internal/templates/sport-equipment/declareIceHockeyStickPart";

/** Declares an ice hockey stick. */
export namespace AutoMovieArchetypeIceHockeyStick {
  export type Dimension = "length" | "head" | "reach" | "width" | "depth" | "mass" | "bladeThickness" | "curve" | "lie" | "neck" | "lean";
  export type Affordance = "blade" | "grip";
  export type Colored = "blade" | "shaft";
  export const COLORS: Readonly<Record<Colored, string>> = { blade: "#1d1d1d", shaft: "#d8d8d8" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", head: "m", reach: "m", width: "m", depth: "m", mass: "kg", bladeThickness: "m", curve: "m", lie: "degrees", neck: "m", lean: "degrees",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 1.6, head: 0.07, reach: 0.3, width: 0.028, depth: 0.022, mass: 0.4, bladeThickness: 0.015, curve: 0.02, lie: 135, neck: 0.1,
  };
  export const BANDS: Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>> = {};
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "lean"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly hand?: "left" | "right";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareIceHockeyStickPart(params);
  }
}
