import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { JERSEY_BARRIER_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeJerseyBarrier/JERSEY_BARRIER_CONSTANTS";
const { JERSEY_BARRIER_BANDS, JERSEY_BARRIER_COLORS, JERSEY_BARRIER_REFERENCE, JERSEY_BARRIER_UNITS } = JERSEY_BARRIER_CONSTANTS;
import { declareJerseyBarrierPart } from "../../internal/templates/AutoMovieArchetypeJerseyBarrier/declareJerseyBarrierPart";

/** Declares a concrete Jersey barrier. */
export namespace AutoMovieArchetypeJerseyBarrier {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "top" | "edge";
  export type Dimension = "length" | "height" | "width" | "top" | "curb" | "lowerFace" | "lowerAngle" | "massPerMetre";
  export type Colored = "block";

  export const COLORS: Readonly<Record<Colored, string>> = JERSEY_BARRIER_COLORS;
  export const UNITS: Readonly<Record<Dimension | "lowerRun" | "mass", AutoMovieModelUnit>> = JERSEY_BARRIER_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = JERSEY_BARRIER_BANDS;
  export const REFERENCE = JERSEY_BARRIER_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a concrete Jersey barrier as a reusable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareJerseyBarrierPart(params);
  }
}
