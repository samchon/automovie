import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import {
  AIRCRAFT_BANDS,
  AIRCRAFT_BUILD,
  AIRCRAFT_COLORS,
  AIRCRAFT_REFERENCE,
  AIRCRAFT_UNITS,
} from "../../internal/templates/aircraft/aircraftConstants";
import { declareAircraftPart } from "../../internal/templates/aircraft/declareAircraftPart";
import type {
  AircraftAffordance,
  AircraftColored,
  AircraftDimension,
  AircraftDrawnDimension,
  AircraftFormDimension,
  AircraftSide,
  DeepPartial,
  IAircraftBuild,
  IAircraftFittings,
  IAircraftSurface,
} from "../../internal/templates/aircraft/types";

/** Declares a high-wing light aircraft with flight controls, cabin doors, propeller and tricycle gear. */
export namespace AutoMovieArchetypeAircraft {
  export type Side = AircraftSide;
  export type Affordance = AircraftAffordance;
  export type DrawnDimension = AircraftDrawnDimension;
  export type FormDimension = AircraftFormDimension;
  export type Dimension = AircraftDimension;
  export type Colored = AircraftColored;
  export type IBuild = IAircraftBuild;
  export type IFittings = IAircraftFittings;
  export type ISurface = IAircraftSurface;

  export const BUILD: Readonly<IBuild> = AIRCRAFT_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = AIRCRAFT_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = AIRCRAFT_UNITS;
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = AIRCRAFT_BANDS;
  export const REFERENCE: Readonly<Record<FormDimension, number>> = AIRCRAFT_REFERENCE;

  export interface IPartParams extends Readonly<Partial<Record<FormDimension, number>>> {
    readonly sizes?: "published" | "specimen";
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly span?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly wingArea?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly form?: Readonly<Partial<Record<FormDimension, number>>>;
    readonly build?: DeepPartial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a light aircraft whose `base` port stands on the ground under its main axle. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareAircraftPart(params);
  }
}
