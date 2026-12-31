import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { PAY_STATION_CONSTANTS } from "../../internal/templates/AutoMovieArchetypePayStation/PAY_STATION_CONSTANTS";
const { PAY_STATION_BANDS, PAY_STATION_BUILD, PAY_STATION_COLORS, PAY_STATION_REFERENCE, PAY_STATION_UNITS } = PAY_STATION_CONSTANTS;
import { declarePayStationPart } from "../../internal/templates/AutoMovieArchetypePayStation/declarePayStationPart";

/** Declares a parking pay station with raised head, display, buttons and slots. */
export namespace AutoMovieArchetypePayStation {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof PAY_STATION_UNITS;
  export type Colored = keyof typeof PAY_STATION_COLORS;
  export type Affordance =
    | "front" | "side" | "face" | "coinSlot" | "cardReader" | "ticket"
    | "keyPlus" | "keyMinus" | "keyCancel" | "keyOk";
  export type IBuild = typeof PAY_STATION_BUILD;
  export const BUILD: Readonly<IBuild> = PAY_STATION_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = PAY_STATION_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = PAY_STATION_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> = PAY_STATION_BANDS;
  export const REFERENCE = PAY_STATION_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly sizes?: "published" | "specimen";
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** Declare a parking pay station as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePayStationPart(params);
  }
}
