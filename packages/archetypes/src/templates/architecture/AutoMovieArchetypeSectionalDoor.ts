import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { SECTIONAL_DOOR_CONSTANTS } from "../../internal/templates/sectional-door/SECTIONAL_DOOR_CONSTANTS";
import { declareSectionalDoorPart } from "../../internal/templates/sectional-door/declareSectionalDoorPart";

const {
  SECTIONAL_DOOR_BUILD,
  SECTIONAL_DOOR_COLORS,
  SECTIONAL_DOOR_REFERENCE,
  SECTIONAL_DOOR_UNITS,
} = SECTIONAL_DOOR_CONSTANTS;

/** Declares a door of level panels that runs up under the ceiling, as a garage has. */
export namespace AutoMovieArchetypeSectionalDoor {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = `panel${number}` | "grip0" | "passage";
  export type Dimension = "width" | "height" | "thickness" | "mass";
  export type DrawDimension = Dimension | "panels";

  export interface IBuild {
    readonly panels: number;
    readonly joint: number;
    readonly radius: number;
    readonly track: number;
    readonly side: number;
    readonly handle: { readonly above: number; readonly width: number; readonly height: number; readonly depth: number };
  }

  export const BUILD: Readonly<IBuild> = SECTIONAL_DOOR_BUILD;
  export type Colored = "panel" | "track" | "handle";
  export const COLORS: Readonly<Record<Colored, string>> = SECTIONAL_DOOR_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = SECTIONAL_DOOR_UNITS;
  export const REFERENCE: Readonly<Record<Dimension, number>> = SECTIONAL_DOOR_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a multi-panel sectional door as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSectionalDoorPart(params);
  }
}
