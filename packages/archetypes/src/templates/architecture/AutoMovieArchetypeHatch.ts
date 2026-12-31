import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { HATCH_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeHatch/HATCH_CONSTANTS";
const { HATCH_BANDS, HATCH_BUILD, HATCH_COLOR, HATCH_UNITS } = HATCH_CONSTANTS;
import { declareHatchPart } from "../../internal/templates/AutoMovieArchetypeHatch/declareHatchPart";

/** Declares a roof hatch with curb, hinged cover, underside push site and mouth. */
export namespace AutoMovieArchetypeHatch {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Affordance = "hinge" | "mouth" | "push";
  export type Dimension = "mass";

  export interface IBuild {
    readonly width: number;
    readonly length: number;
    readonly curb: number;
    readonly wall: number;
    readonly cover: number;
    readonly swing: number;
  }

  /** Bilco Type S roof hatch dimensions. */
  export const BUILD: Readonly<IBuild> = HATCH_BUILD;

  export const COLOR = HATCH_COLOR;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HATCH_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = HATCH_BANDS;

  export interface IPartParams {
    readonly mass?: Measure;
    readonly build?: Partial<IBuild>;
    readonly color?: string;
  }
  export type IInput = IPartParams;

  /** Declare a steel roof hatch as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHatchPart(params);
  }
}
