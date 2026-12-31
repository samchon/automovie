import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareKayakPaddlePart } from "../../internal/templates/kayakPaddle/declareKayakPaddlePart";

/** A straight kayak paddle with a blade at either end and a feathering half. */
export namespace AutoMovieArchetypeKayakPaddle {
  export type Affordance =
    | "leftShaftGrip" | "rightShaftGrip" | "leftGrip" | "rightGrip"
    | "leftTip" | "rightTip" | "feather";
  export type Dimension =
    | "length" | "bladeLength" | "bladeWidth" | "bladeThickness" | "shaftDiameter"
    | "gripSpacing" | "gripLength" | "ferruleLength" | "featherTurn" | "mass";
  export type Colored = "shaft" | "blade" | "ferrule";
  export const COLORS: Readonly<Record<Colored, string>> = {
    shaft: "#353b40",
    blade: "#e3af2b",
    ferrule: "#1d2023",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m", bladeLength: "m", bladeWidth: "m", bladeThickness: "m", shaftDiameter: "m",
    gripSpacing: "m", gripLength: "m", ferruleLength: "m", featherTurn: "degrees", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    length: 2.2, bladeLength: 0.48, bladeWidth: 0.165, bladeThickness: 0.008,
    shaftDiameter: 0.03, gripSpacing: 0.5, gripLength: 0.12, ferruleLength: 0.06,
    featherTurn: 90, mass: 0.9,
  };
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareKayakPaddlePart(params, { colors: COLORS, reference: REFERENCE });
  }
}