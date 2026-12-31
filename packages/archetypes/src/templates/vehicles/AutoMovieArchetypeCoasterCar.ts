import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { CoasterCarColored } from "../../internal/templates/coasterCar/CoasterCarColored";
import type { CoasterCarDimension } from "../../internal/templates/coasterCar/CoasterCarDimension";
import type { CoasterCarSlot } from "../../internal/templates/coasterCar/CoasterCarSlot";
import type { ICoasterCarBuild } from "../../internal/templates/coasterCar/ICoasterCarBuild";
import type { ICoasterCarPartInput } from "../../internal/templates/coasterCar/ICoasterCarPartInput";
import { COASTER_CAR_CONSTANTS } from "../../internal/templates/coasterCar/COASTER_CAR_CONSTANTS";
import { declareCoasterCar } from "../../internal/templates/coasterCar/declareCoasterCar";

/** A single-seat coaster car on four rolling wheels with revolved rims and optional latched lap bar. */
export namespace AutoMovieArchetypeCoasterCar {
  export type Affordance = "seat" | "boarding" | "running" | "restraint" | "restraintBar";
  export type Slot = CoasterCarSlot;
  export type Dimension = CoasterCarDimension;
  export type Colored = CoasterCarColored;
  export type ICarBuild = ICoasterCarBuild;
  export type IPartParams = ICoasterCarPartInput;

  export const COLORS: Readonly<Record<Colored, string>> = COASTER_CAR_CONSTANTS.colors;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = COASTER_CAR_CONSTANTS.units;
  export const REFERENCE: Readonly<Record<Dimension, number>> = COASTER_CAR_CONSTANTS.reference;
  export const BUILD: Readonly<ICarBuild> = COASTER_CAR_CONSTANTS.build;

  /** Declare the single-seat coaster car assembly. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCoasterCar(params);
  }
}
