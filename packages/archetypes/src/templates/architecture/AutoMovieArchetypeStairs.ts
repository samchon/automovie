import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelOption, IAutoMoviePartAssembly } from "@automovie/interface";

import { STAIRS_CONSTANTS } from "../../internal/templates/stairs/STAIRS_CONSTANTS";
const { STAIRS_BANDS, STAIRS_BUILD, STAIRS_COLORS, STAIRS_LANDING, STAIRS_OCCUPANCIES, STAIRS_REFERENCE, STAIRS_UNITS } = STAIRS_CONSTANTS;
import { declareStairsPart } from "../../internal/templates/stairs/declareStairsPart";

/** A straight flight of stairs rising along `+Z`. */
export namespace AutoMovieArchetypeStairs {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Rail = "left" | "right" | "both" | "none";
  export const RAILS: readonly Rail[] = ["left", "right", "both", "none"];
  export interface IBuild { readonly clearance: number; readonly extension: number; }
  export const BUILD: Readonly<IBuild> = STAIRS_BUILD;
  export const CLEARANCE: number = STAIRS_BUILD.clearance;
  export const EXTENSION: number = STAIRS_BUILD.extension;
  export type Colored = "steps" | "rail";
  export const COLORS: Readonly<Record<Colored, string>> = STAIRS_COLORS;
  export const LANDING: number = STAIRS_LANDING;
  export type Dimension = keyof typeof STAIRS_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = STAIRS_UNITS;
  export type Occupancy = "under50" | "over50";
  export const OCCUPANCIES: Readonly<Record<Occupancy, IAutoMovieModelOption<Dimension>>> = STAIRS_OCCUPANCIES;
  export const BANDS: Readonly<Record<"riser" | "railHeight" | "railDiameter", IAutoMovieModelBand>> = STAIRS_BANDS;
  export const REFERENCE = STAIRS_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "slant">, Measure>>> {
    readonly steps?: number;
    readonly rail?: Rail;
    readonly occupancy?: Occupancy;
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStairsPart(params);
  }
}