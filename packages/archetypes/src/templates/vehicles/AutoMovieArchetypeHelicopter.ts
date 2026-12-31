import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { IHelicopterBuild } from "../../internal/templates/helicopter/IHelicopterBuild";
import { declareHelicopter } from "../../internal/templates/helicopter/declareHelicopter";
import { HELICOPTER_CONSTANTS } from "../../internal/templates/helicopter/HELICOPTER_CONSTANTS";

type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/** A light helicopter with cabin doors, cyclic/collective/pedals, main/tail rotors and landing skids. */
export namespace AutoMovieArchetypeHelicopter {
  export type Side = "left" | "right";
  export type Row = "Front" | "Rear";
  export type Affordance =
    | "cabin" | "leftSkid" | "rightSkid" | "tail" | "mainRotor" | "tailRotor"
    | `mainBlade${number}` | `tailBlade${number}`
    | `${Side}${Row}${"Door" | "DoorGrip" | "DoorPull" | "SillEdge" | "Seat"}`
    | `${Side}${"Collective" | "CollectiveGrip" | "CyclicGrip"}`
    | `${Side}${"Pedal" | "SeatLeftPedal" | "SeatRightPedal"}`
    | "cyclicPitch" | "cyclicRoll";
  export type DrawnDimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";
  export type FormDimension =
    | "noseAheadRatio" | "shoulderBehindRatio" | "cabinBackRatio" | "skidAheadRatio"
    | "finRatio" | "floorRatio" | "roofRatio" | "boomRatio" | "chinRatio" | "noseTopRatio"
    | "noseHalfRatio" | "boomHalfRatio" | "boomTaperRatio" | "treadRatio"
    | "hubRadius" | "mastRadius" | "skidRadius" | "mainChord" | "tailChord"
    | "bladeThickness" | "tailHubOffset" | "finThickness";
  export type Dimension = DrawnDimension | FormDimension;
  export type Colored = "body" | "trim" | "blades" | "glass" | "seats" | "controls" | "skids";
  export type IBuild = IHelicopterBuild;

  export const BUILD: Readonly<IBuild> = HELICOPTER_CONSTANTS.build;

  export const COLORS: Readonly<Record<Colored, string>> = HELICOPTER_CONSTANTS.colors;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HELICOPTER_CONSTANTS.units;
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = HELICOPTER_CONSTANTS.bands;
  export const REFERENCE: Readonly<Record<DrawnDimension, number> & Record<FormDimension, number>> = HELICOPTER_CONSTANTS.reference;

  export interface IPartParams extends Readonly<Partial<Record<FormDimension, number>>> {
    readonly sizes?: "published" | "specimen";
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly rotor?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly tailRotor?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly mass?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly form?: Readonly<Partial<Record<FormDimension, number>>>;
    readonly build?: DeepPartial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare the helicopter part with cabin doors, seats, flight controls, rotors and blade-pitch couplings. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHelicopter(params);
  }
}
