import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareDartPart } from "../../../internal/templates/sport-equipment/declareDartPart";

/** Declares a dart that is thrown at a dartboard. */
export namespace AutoMovieArchetypeDart {
  export type Affordance = "grip" | "tip" | "tail";
  export type Dimension = "length" | "pointLength" | "barrelLength" | "barrelDiameter" | "flightWidth" | "mass";
  export const UNITS: Readonly<Record<Dimension, "m" | "kg">> = {
    length: "m", pointLength: "m", barrelLength: "m", barrelDiameter: "m", flightWidth: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 0.1525, pointLength: 0.032, barrelLength: 0.0495, barrelDiameter: 0.00673, flightWidth: 0.04, mass: 0.022,
  };
  export interface IBuild {
    needle: number;
    stem: number;
    flight: { long: number; thick: number; edge: readonly ICorner[] };
  }
  export interface ICorner { out: number; up: number }
  export const BUILD: Readonly<IBuild> = {
    needle: 0.35,
    stem: 0.7,
    flight: { long: 1.1, thick: 0.008, edge: [{ out: 0.6, up: 0 }, { out: 1, up: 0.3 }, { out: 1, up: 0.55 }] },
  };
  export type Colored = "point" | "barrel" | "stem" | "flight";
  export const COLORS: Readonly<Record<Colored, string>> = { point: "#c3c7cc", barrel: "#7d8288", stem: "#1d1f22", flight: "#b3261e" };
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IExpression<string>>>> {
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDartPart(params);
  }
}
