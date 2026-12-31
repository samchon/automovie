import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { LOADING_TOWER_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeLoadingTower/LOADING_TOWER_CONSTANTS";
const { LOADING_TOWER_COLORS, LOADING_TOWER_REFERENCE, LOADING_TOWER_UNITS } = LOADING_TOWER_CONSTANTS;
import { declareLoadingTowerPart } from "../../internal/templates/AutoMovieArchetypeLoadingTower/declareLoadingTowerPart";

/** Declares a wheeled timber loading tower with boarding slab, platform, gangway and rolling wheels. */
export namespace AutoMovieArchetypeLoadingTower {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof LOADING_TOWER_UNITS;
  export type Colored = keyof typeof LOADING_TOWER_COLORS;
  export type Affordance = "boarding" | "platform" | "gangway" | "door";
  export const COLORS: Readonly<Record<Colored, string>> = LOADING_TOWER_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = LOADING_TOWER_UNITS;
  export const REFERENCE = LOADING_TOWER_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a wheeled timber loading tower as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLoadingTowerPart(params);
  }
}
