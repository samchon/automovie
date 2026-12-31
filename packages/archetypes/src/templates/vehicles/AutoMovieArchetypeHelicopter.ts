import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareHelicopterPart } from "../../internal/templates/helicopter/declareHelicopterPart";

/** A light helicopter with a main rotor, tail rotor and landing skids. */
export namespace AutoMovieArchetypeHelicopter {
  export type Affordance = "cabin" | "leftSkid" | "rightSkid" | "tail" | "mainRotor";
  export type Dimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";
  export type Colored = "body" | "glass" | "blades" | "skids";
  export const COLORS: Readonly<Record<Colored, string>> = {
    body: "#e7e9ec", glass: "#9fc4d8", blades: "#363a3f", skids: "#80868d",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", width: "m", height: "m", rotor: "m", tailRotor: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 11.9, width: 2.4, height: 3.28, rotor: 10.06, tailRotor: 1.65, mass: 1066,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHelicopterPart(params, { colors: COLORS, reference: REFERENCE });
  }
}