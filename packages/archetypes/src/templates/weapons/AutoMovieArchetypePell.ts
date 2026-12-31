import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declarePellPart } from "../../../internal/templates/weapons/declarePellPart";

/** A training pell on braced feet or set into the ground. */
export namespace AutoMovieArchetypePell {
  export type Affordance = "target" | "top";
  export type Dimension = "height" | "diameter" | "mass" | "braceHeight";
  export type Footing = "stand" | "ground";
  export const REFERENCE = { height: 1.83, diameter: 0.2, mass: 43, braceHeight: 0.6 } as const;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", diameter: "m", mass: "kg", braceHeight: "m",
  };
  export type Colored = "wood";
  export const COLORS: Readonly<Record<Colored, string>> = { wood: "#8a6a44" };
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPostPartParams {
    readonly height?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export interface IStandPartParams extends IPostPartParams {
    readonly footing?: "stand";
    readonly braceHeight?: PartMeasure;
  }
  export interface IGroundPartParams extends IPostPartParams {
    readonly footing: "ground";
  }
  export type IPartParams = IStandPartParams | IGroundPartParams;

  /** Declare a pell with its target and top places. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePellPart(params);
  }
}
