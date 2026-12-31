import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { RAMP_CONSTANTS } from "../../internal/templates/ramp/RAMP_CONSTANTS";
const { RAMP_BANDS, RAMP_BUILD, RAMP_COLORS, RAMP_REFERENCE, RAMP_UNITS } = RAMP_CONSTANTS;
import { declareRampPart } from "../../internal/templates/ramp/declareRampPart";

/** A straight inclined ramp with a level top landing and optional handrails. */
export namespace AutoMovieArchetypeRamp {
  type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Rail = "left" | "right" | "both" | "none";
  export interface IBuild { readonly landing: number; readonly extension: number; readonly posts: number; }
  export const BUILD: Readonly<IBuild> = RAMP_BUILD;
  export const LANDING: number = RAMP_BUILD.landing;
  export type Colored = "ramp" | "rail";
  export const COLORS: Readonly<Record<Colored, string>> = RAMP_COLORS;
  export type Dimension = keyof typeof RAMP_UNITS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = RAMP_UNITS;
  export const BANDS: Readonly<Record<"slope" | "rise", IAutoMovieModelBand>> = RAMP_BANDS;
  export const REFERENCE = RAMP_REFERENCE;
  export interface IPartParams extends Readonly<Partial<Record<Exclude<Dimension, "run" | "length">, Measure>>> {
    readonly rail?: Rail;
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRampPart(params);
  }
}