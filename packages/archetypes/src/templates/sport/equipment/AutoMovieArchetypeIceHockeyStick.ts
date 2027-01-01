import { ICE_HOCKEY_STICK_BANDS } from "../../../internal/templates/sport-equipment/ICE_HOCKEY_STICK_BANDS";
import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareIceHockeyStickPart } from "../../../internal/templates/sport-equipment/declareIceHockeyStickPart";

/** Declares an ice hockey stick. */
export namespace AutoMovieArchetypeIceHockeyStick {
  export type Dimension =
    | "length" | "head" | "reach" | "width" | "depth" | "mass"
    | "bladeThickness" | "curve" | "lie" | "neck" | "lean";
  export type Affordance = "blade" | "grip";
  export type Colored = "blade" | "shaft";
  export const COLORS: Readonly<Record<Colored, string>> = { blade: "#1d1d1d", shaft: "#d8d8d8" };
  export const UNITS: Readonly<Record<Dimension, "m" | "kg" | "degrees">> = {
    length: "m", head: "m", reach: "m", width: "m", depth: "m", mass: "kg",
    bladeThickness: "m", curve: "m", lie: "degrees", neck: "m", lean: "degrees",
  };
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    length: 1.63, reach: 0.32, width: 0.03, depth: 0.025, curve: 0.03, lie: 135, neck: 0.08, mass: 0.4,
  };

  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = ICE_HOCKEY_STICK_BANDS;
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "lean"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly hand?: "left" | "right";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIceHockeyStickPart(params);
  }
}
