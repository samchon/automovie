import type { IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareIceHockeyStickPart } from "../../../internal/templates/sport-equipment/declareIceHockeyStickPart";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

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
  const source = {
    type: "web" as const,
    title: "IIHF Official Rule Book 2026/27, Rule 10.1",
    address: "https://test.rulebook.iihf.com/documents/rule-book-2026-27/10",
    reads: "blade 5.0 to 7.6 cm wide",
  } as const;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = {
    head: AutoMovieArchetypeDraw.band("m", 0.05, 0.076, source),
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass" | "lean"> | "massKg", IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly hand?: "left" | "right";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareIceHockeyStickPart(params);
  }
}
