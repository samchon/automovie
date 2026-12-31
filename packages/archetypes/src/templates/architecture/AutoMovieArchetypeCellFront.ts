import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { CELL_FRONT_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeCellFront/CELL_FRONT_CONSTANTS";
const { CELL_FRONT_BANDS, CELL_FRONT_COLORS, CELL_FRONT_REFERENCE, CELL_FRONT_UNITS } = CELL_FRONT_CONSTANTS;
import { declareCellFrontPart } from "../../internal/templates/AutoMovieArchetypeCellFront/declareCellFrontPart";

/** Declares the barred front of a prison cell, as wide as the cell. */
export namespace AutoMovieArchetypeCellFront {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = `bar${number}`;
  export type Dimension = "width" | "height" | "diameter" | "spacing" | "brace" | "flat" | "flatWidth" | "mass";
  export type Source = "published" | "specimen";
  export type Colored = "bars";

  export const COLORS: Readonly<Record<Colored, string>> = CELL_FRONT_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CELL_FRONT_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = CELL_FRONT_BANDS;
  export const REFERENCE = CELL_FRONT_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly source?: Source;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a barred prison cell front as a composable part with `bar1..barN` grip sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCellFrontPart(params);
  }
}
