import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { REFRIGERATOR_CONSTANTS } from "../../internal/templates/refrigerator/REFRIGERATOR_CONSTANTS";
import { declareRefrigeratorPart } from "../../internal/templates/refrigerator/declareRefrigeratorPart";

const { REFRIGERATOR_BANDS, REFRIGERATOR_BUILD, REFRIGERATOR_COLORS, REFRIGERATOR_UNITS } = REFRIGERATOR_CONSTANTS;

/** A fridge with a freezer, each behind a door with a handle. */
export namespace AutoMovieArchetypeRefrigerator {
  export type Affordance =
    | "freezerDoor"
    | "freezerGrip"
    | "fridgeDoor"
    | "fridgeGrip"
    | `shelf${number}`;

  export type Dimension = "depth" | "height" | "mass" | "pullHeight" | "width";
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = REFRIGERATOR_UNITS;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = REFRIGERATOR_BANDS;

  export interface IHandle {
    readonly radius: number;
    readonly length: number;
    readonly reach: number;
    readonly mount: number;
  }

  export interface IBuild {
    readonly freezer: number;
    readonly shelves: number;
    readonly swing: number;
    readonly wall: number;
    readonly door: number;
    readonly glass: number;
    readonly density: number;
    readonly glassDensity: number;
    readonly handleDensity: number;
    readonly handle: IHandle;
  }

  export const BUILD: Readonly<IBuild> = REFRIGERATOR_BUILD;
  export type Colored = "body" | "metal" | "shelf";
  export const COLORS: Readonly<Record<Colored, string>> = REFRIGERATOR_COLORS;

  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly mass?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly build?: Readonly<Partial<Omit<IBuild, "density" | "glassDensity" | "handleDensity">>>;
    readonly sizes?: "published" | "specimen";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export type IInput = IPartParams;

  /** Declare a fridge-freezer as a composable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRefrigeratorPart(params);
  }
}
