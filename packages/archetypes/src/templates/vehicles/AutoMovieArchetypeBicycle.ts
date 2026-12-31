import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { BICYCLE_BUILD } from "../../internal/templates/bicycle/BICYCLE_BUILD";
import { BICYCLE_COLORS } from "../../internal/templates/bicycle/BICYCLE_COLORS";
import { BICYCLE_REFERENCE } from "../../internal/templates/bicycle/BICYCLE_REFERENCE";
import { BICYCLE_UNITS } from "../../internal/templates/bicycle/BICYCLE_UNITS";
import type { BicycleColored } from "../../internal/templates/bicycle/BicycleColored";
import type { BicycleDimension } from "../../internal/templates/bicycle/BicycleDimension";
import type { IBicycleBuild } from "../../internal/templates/bicycle/IBicycleBuild";
import type { IBicycleChain } from "../../internal/templates/bicycle/IBicycleChain";
import type { IBicycleGear } from "../../internal/templates/bicycle/IBicycleGear";
import { declareBicyclePart } from "../../internal/templates/bicycle/declareBicyclePart";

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
