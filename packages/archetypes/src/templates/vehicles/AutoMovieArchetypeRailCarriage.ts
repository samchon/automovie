import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMoviePartAssembly } from "@automovie/interface";

import {
  RAIL_CARRIAGE_BANDS,
  RAIL_CARRIAGE_BUILD,
  RAIL_CARRIAGE_COLORS,
  RAIL_CARRIAGE_REFERENCE,
  RAIL_CARRIAGE_UNITS,
  declareRailCarriagePart,
  type IRailCarriageBuild,
  type IRailCarriagePartInput,
  type IRailCarriageReference,
  type IRailDoorway,
  type IRailTruck,
  type IRailTruckPlace,
  type RailCarriageAffordance,
  type RailCarriageColored,
  type RailCarriageDimension,
  type RailCarriageDoorwayId,
  type RailCarriageTruckId,
} from "../../internal/templates/railCarriage/declareRailCarriagePart";
import { declareRailCarriagePlatformPart } from "../../internal/templates/railCarriage/declareRailCarriagePlatformPart";
import type { AutoMovieArchetypeRailPlatform } from "./AutoMovieArchetypeRailPlatform";

/** A level-boarding rapid-transit rail carriage on swiveling trucks with paired sliding side doors. */
export namespace AutoMovieArchetypeRailCarriage {
  export type Dimension = RailCarriageDimension;
  export type Colored = RailCarriageColored;
  export type DoorwayId = RailCarriageDoorwayId;
  export type TruckId = RailCarriageTruckId;
  export type Affordance = RailCarriageAffordance;
  export type IDoorway = IRailDoorway;
  export type ITruck = IRailTruck;
  export type ITruckPlace = IRailTruckPlace;
  export type IBuild = IRailCarriageBuild;
  export type IReference = IRailCarriageReference;
  export type IPartParams = IRailCarriagePartInput;
  export type IPlatformPartParams = AutoMovieArchetypeRailPlatform.IPartParams;

  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> = RAIL_CARRIAGE_BANDS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = RAIL_CARRIAGE_UNITS;
  export const BUILD: Readonly<IBuild> = RAIL_CARRIAGE_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = RAIL_CARRIAGE_COLORS;
  export const REFERENCE: Readonly<IReference> = RAIL_CARRIAGE_REFERENCE;

  /** Declare the rail carriage part with paired sliding doors, bogie trucks, steel wheel rolling bands and optional standing fittings. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRailCarriagePart(params);
  }

  /** Declare the matching level-boarding station platform part. */
  export function partPlatform(params?: IPlatformPartParams): IAutoMoviePartAssembly {
    return declareRailCarriagePlatformPart(params);
  }
}
