import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import {
  BICYCLE_BUILD,
  BICYCLE_COLORS,
  BICYCLE_REFERENCE,
  BICYCLE_UNITS,
  declareBicyclePart,
  type BicycleColored,
  type BicycleDimension,
  type IBicycleBuild,
  type IBicycleChain,
  type IBicycleGear,
} from "../../internal/templates/bicycle/declareBicyclePart";

/** A road bicycle with steering fork, crank, level pedals, spoked wheels and optional gears. */
export namespace AutoMovieArchetypeBicycle {
  export type Affordance =
    | "seat" | "leftGrip" | "rightGrip" | "leftPedal" | "rightPedal"
    | "steering" | "crank" | "leftSpindle" | "rightSpindle" | "frontSpin" | "rearSpin";
  export type Dimension = BicycleDimension;
  export type Colored = BicycleColored;
  export type IBuild = IBicycleBuild;
  export type IChain = IBicycleChain;
  export type IGear = IBicycleGear;

  export const BUILD: Readonly<IBuild> = BICYCLE_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = BICYCLE_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = BICYCLE_UNITS;
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = BICYCLE_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly gears?: readonly IGear[];
    readonly spokes?: number;
    readonly build?: Readonly<Partial<IBuild>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBicyclePart(params);
  }
}
