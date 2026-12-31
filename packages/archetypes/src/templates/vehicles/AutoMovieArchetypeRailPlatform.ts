import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import {
  RAIL_PLATFORM_BUILD,
  RAIL_PLATFORM_COLORS,
  RAIL_PLATFORM_UNITS,
  declareRailPlatformPart,
  type IRailPlatformBuild,
  type RailPlatformColored,
  type RailPlatformDimension,
} from "../../internal/templates/railPlatform/declareRailPlatformPart";

/** A level-boarding station platform beside a rail vehicle. */
export namespace AutoMovieArchetypeRailPlatform {
  export type Affordance = "platform" | "platformEdge";
  export type IBuild = IRailPlatformBuild;
  export type Dimension = RailPlatformDimension;
  export type Colored = RailPlatformColored;

  export const BUILD: Readonly<IBuild> = RAIL_PLATFORM_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = RAIL_PLATFORM_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = RAIL_PLATFORM_UNITS;
  export const REFERENCE: Readonly<IBuild> = RAIL_PLATFORM_BUILD;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a station platform whose `base` port stands at the vehicle origin at rail-top height. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRailPlatformPart(params);
  }
}
