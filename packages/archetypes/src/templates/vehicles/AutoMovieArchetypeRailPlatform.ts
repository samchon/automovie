import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IRailPlatformBuild } from "../../internal/templates/railPlatform/IRailPlatformBuild";
import { RAIL_PLATFORM_BUILD } from "../../internal/templates/railPlatform/RAIL_PLATFORM_BUILD";
import { RAIL_PLATFORM_COLORS } from "../../internal/templates/railPlatform/RAIL_PLATFORM_COLORS";
import { RAIL_PLATFORM_UNITS } from "../../internal/templates/railPlatform/RAIL_PLATFORM_UNITS";
import type { RailPlatformColored } from "../../internal/templates/railPlatform/RailPlatformColored";
import type { RailPlatformDimension } from "../../internal/templates/railPlatform/RailPlatformDimension";
import { declareRailPlatformPart } from "../../internal/templates/railPlatform/declareRailPlatformPart";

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
