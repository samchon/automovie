import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareAircraftPart } from "../../internal/templates/aircraft/declareAircraftPart";

/** A light aircraft with fixed wings, tail, propeller and landing gear. */
export namespace AutoMovieArchetypeAircraft {
  export type Affordance = "seat" | "leftWing" | "rightWing" | "nose" | "propeller";
  export type Dimension = "length" | "span" | "height" | "wingArea" | "mass";
  export type Colored = "body" | "wings" | "glass" | "tyres" | "blades";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#e8e8e8", wings: "#d9dde2", glass: "#9fc4d8", tyres: "#222222", blades: "#444444",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", span: "m", height: "m", wingArea: "m2", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 8.28, span: 11, height: 2.72, wingArea: 16.2, mass: 767,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAircraftPart(params, { colors: COLORS, reference: REFERENCE });
  }
}