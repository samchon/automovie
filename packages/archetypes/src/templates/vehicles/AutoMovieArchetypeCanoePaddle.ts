import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareCanoePaddlePart } from "../../internal/templates/canoePaddle/declareCanoePaddlePart";

/** A wooden canoe paddle with one blade and a transverse T grip. */
export namespace AutoMovieArchetypeCanoePaddle {
  export type Affordance = "shaft" | "shaftGrip" | "grip" | "tip";
  export type Dimension =
    | "length" | "bladeLength" | "bladeWidth" | "bladeThickness" | "shaftDiameter"
    | "gripSetback" | "gripLength" | "topGripLength" | "topGripDiameter" | "mass";
  export type Colored = "shaft" | "blade" | "grip";
  export const COLORS: Readonly<Record<Colored, string>> = {
    shaft: "#b7854d",
    blade: "#b7854d",
    grip: "#5d3c25",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", bladeLength: "m", bladeWidth: "m", bladeThickness: "m", shaftDiameter: "m",
    gripSetback: "m", gripLength: "m", topGripLength: "m", topGripDiameter: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 1.4224, bladeLength: 0.4826, bladeWidth: 0.185, bladeThickness: 0.009,
    shaftDiameter: 0.031, gripSetback: 0.24, gripLength: 0.14, topGripLength: 0.11,
    topGripDiameter: 0.034, mass: 0.68,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCanoePaddlePart(params, { colors: COLORS, reference: REFERENCE });
  }
}