import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AIRCRAFT_BANDS } from "../../internal/templates/aircraft/AIRCRAFT_BANDS";
import { AIRCRAFT_BUILD } from "../../internal/templates/aircraft/AIRCRAFT_BUILD";
import { AIRCRAFT_COLORS } from "../../internal/templates/aircraft/AIRCRAFT_COLORS";
import { AIRCRAFT_REFERENCE } from "../../internal/templates/aircraft/AIRCRAFT_REFERENCE";
import { AIRCRAFT_UNITS } from "../../internal/templates/aircraft/AIRCRAFT_UNITS";
import { declareAircraftPart } from "../../internal/templates/aircraft/declareAircraftPart";
import type { AircraftAffordance } from "../../internal/templates/aircraft/AircraftAffordance";
import type { AircraftColored } from "../../internal/templates/aircraft/AircraftColored";
import type { AircraftDimension } from "../../internal/templates/aircraft/AircraftDimension";
import type { AircraftDrawnDimension } from "../../internal/templates/aircraft/AircraftDrawnDimension";
import type { AircraftFormDimension } from "../../internal/templates/aircraft/AircraftFormDimension";
import type { AircraftSide } from "../../internal/templates/aircraft/AircraftSide";
import type { DeepPartial } from "../../internal/templates/aircraft/DeepPartial";
import type { IAircraftBuild } from "../../internal/templates/aircraft/IAircraftBuild";
import type { IAircraftFittings } from "../../internal/templates/aircraft/IAircraftFittings";
import type { IAircraftSurface } from "../../internal/templates/aircraft/IAircraftSurface";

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
