import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { MOVING_WALKWAY_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeMovingWalkway/MOVING_WALKWAY_CONSTANTS";
const { MOVING_WALKWAY_BANDS, MOVING_WALKWAY_BUILD, MOVING_WALKWAY_COLORS, MOVING_WALKWAY_REFERENCE, MOVING_WALKWAY_SIDES, MOVING_WALKWAY_UNITS } = MOVING_WALKWAY_CONSTANTS;
import { declareMovingWalkwayPart } from "../../internal/templates/AutoMovieArchetypeMovingWalkway/declareMovingWalkwayPart";

/** Declares a horizontal moving walkway with landings, skirts, balustrades, handrails and pallet band. */
export namespace AutoMovieArchetypeMovingWalkway {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof MOVING_WALKWAY_UNITS;
  export type Colored = keyof typeof MOVING_WALKWAY_COLORS;
  export type Affordance = "entryLanding" | "exitLanding" | "band" | "leftHandrail" | "rightHandrail";
  export interface IPallets { readonly pitch: number; readonly turn: number }
  export const BUILD: Readonly<IPallets> = MOVING_WALKWAY_BUILD;
  export const SIDES = MOVING_WALKWAY_SIDES;
  export const COLORS: Readonly<Record<Colored, string>> = MOVING_WALKWAY_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = MOVING_WALKWAY_UNITS;
  export const REFERENCE = MOVING_WALKWAY_REFERENCE;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = MOVING_WALKWAY_BANDS;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly pallets?: Partial<IPallets>;
    readonly sides?: Readonly<{
      readonly skirt?: Partial<typeof MOVING_WALKWAY_SIDES.skirt>;
      readonly balustrade?: Partial<typeof MOVING_WALKWAY_SIDES.balustrade>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a horizontal moving walkway as a composable part. */
  export function part(input: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMovingWalkwayPart(input);
  }
}
