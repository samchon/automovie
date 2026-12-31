import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { FIRE_HYDRANT_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeFireHydrant/FIRE_HYDRANT_CONSTANTS";
const { FIRE_HYDRANT_BANDS, FIRE_HYDRANT_COLORS, FIRE_HYDRANT_REFERENCE, FIRE_HYDRANT_UNITS } = FIRE_HYDRANT_CONSTANTS;
import { declareFireHydrantPart } from "../../internal/templates/AutoMovieArchetypeFireHydrant/declareFireHydrantPart";

/** Declares a fire hydrant with its operating nut and its outlets. */
export namespace AutoMovieArchetypeFireHydrant {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "leftHoseMouth" | "rightHoseMouth" | "nut" | "pumper";
  export type Dimension =
    | "diameter" | "height" | "hoseBore" | "hoseReach" | "mass"
    | "nozzleHeight" | "nut" | "nutHeight" | "nutTurn" | "pumperBore" | "pumperReach";
  export type Outlet = "pumper" | "hoseLeft" | "hoseRight";
  export type Colored = "body" | "nut";

  export const COLORS: Readonly<Record<Colored, string>> = FIRE_HYDRANT_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = FIRE_HYDRANT_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = FIRE_HYDRANT_BANDS;
  export const REFERENCE = FIRE_HYDRANT_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly outlets?: readonly Outlet[];
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a fire hydrant as a reusable part exposing `nut` control/site and outlet mouth sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireHydrantPart(params);
  }
}
