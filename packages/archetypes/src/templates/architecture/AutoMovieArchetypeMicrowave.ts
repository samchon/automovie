import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { MICROWAVE_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeMicrowave/MICROWAVE_CONSTANTS";
const { MICROWAVE_BANDS, MICROWAVE_BUILD, MICROWAVE_COLORS, MICROWAVE_UNITS } = MICROWAVE_CONSTANTS;
import { declareMicrowavePart } from "../../internal/templates/AutoMovieArchetypeMicrowave/declareMicrowavePart";

/** Declares a countertop microwave with cavity, hinged door and keypad. */
export namespace AutoMovieArchetypeMicrowave {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof MICROWAVE_UNITS;
  export type Colored = keyof typeof MICROWAVE_COLORS;
  export type Affordance = "inside" | "top" | "door" | "doorGrip";
  export type IBuild = typeof MICROWAVE_BUILD;
  export const BUILD: Readonly<IBuild> = MICROWAVE_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = MICROWAVE_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = MICROWAVE_UNITS;
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> = MICROWAVE_BANDS;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a countertop microwave as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareMicrowavePart(params);
  }
}
