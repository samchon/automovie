import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { CAR_BANDS } from "../../internal/templates/car/CAR_BANDS";
import { CAR_BUILD } from "../../internal/templates/car/CAR_BUILD";
import { CAR_COLORS } from "../../internal/templates/car/CAR_COLORS";
import { CAR_KINDS } from "../../internal/templates/car/CAR_KINDS";
import { CAR_READINGS } from "../../internal/templates/car/CAR_READINGS";
import { CAR_REFERENCE } from "../../internal/templates/car/CAR_REFERENCE";
import { CAR_UNITS } from "../../internal/templates/car/CAR_UNITS";
import { declareCarPart } from "../../internal/templates/car/declareCarPart";
import type { CarAffordance } from "../../internal/templates/car/CarAffordance";
import type { CarColored } from "../../internal/templates/car/CarColored";
import type { CarDimension } from "../../internal/templates/car/CarDimension";
import type { CarInstalled } from "../../internal/templates/car/CarInstalled";
import type { CarKind } from "../../internal/templates/car/CarKind";
import type { CarModel } from "../../internal/templates/car/CarModel";
import type { CarTyre } from "../../internal/templates/car/CarTyre";
import type { DeepPartial } from "../../internal/templates/car/DeepPartial";
import type { ICarBody } from "../../internal/templates/car/ICarBody";
import type { ICarBuild } from "../../internal/templates/car/ICarBuild";
import type { ICarCockpit } from "../../internal/templates/car/ICarCockpit";
import type { ICarHandle } from "../../internal/templates/car/ICarHandle";

/** Declares a four-wheeled road car with doors, windows, lids, steering, suspension and cockpit. */
export namespace AutoMovieArchetypeCar {
  export type Kind = CarKind;
  export type Model = CarModel;
  export type Tyre = CarTyre;
  export type IBody = ICarBody;
  export type ICockpit = ICarCockpit;
  export type IBuild = ICarBuild;
  export type IHandle = ICarHandle;
  export type Dimension = CarDimension;
  export type Affordance = CarAffordance;
  export type Colored = CarColored;
  export type Installed = CarInstalled;

  export const KINDS: readonly Kind[] = CAR_KINDS;
  export const FLOOR = 0.3;
  export const ROCKER: number = CAR_READINGS.rocker;
  export const BELT: number = CAR_READINGS.belt;
  export const WINDOW: number = CAR_READINGS.window;
  export const DOOR_AXLE: number = CAR_READINGS.doorAxle;
  export const DOOR_LEAD: number = CAR_READINGS.doorLead;
  export const DOOR_SPAN: number = CAR_READINGS.doorSpan;
  export const PILLAR_SGRP: number = CAR_READINGS.pillarSeat;
  export const REAR_DOOR: number = CAR_READINGS.rearDoor;
  export const REAR_SGRP: number = CAR_READINGS.rearSeat;
  export const HANDLE: Readonly<IHandle> = CAR_BUILD.handle;
  export const OCCUPANT: number = CAR_READINGS.occupant;
  export const FOOT: number = CAR_READINGS.foot;
  export const BALL: number = CAR_READINGS.ball;
  export const WHEEL_AFT: number = CAR_READINGS.wheelAft;
  export const WHEEL_HEIGHT: number = CAR_READINGS.wheelHeight;
  export const TAILGATE: number = CAR_BUILD.opening.tailgate;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CAR_UNITS;
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = CAR_BANDS;
  export const BUILD: Readonly<IBuild> = CAR_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = CAR_COLORS;
  export const CHOICES = { kind: KINDS } as const;
  export const REFERENCE = CAR_REFERENCE;

  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly kind?: Kind | "own";
    readonly drive?: "left" | "right";
    readonly model?: Model | "specimen";
    readonly tyre?: Tyre;
    readonly body?: IBody;
    readonly engine?: boolean;
    readonly cockpit?: ICockpit;
    readonly build?: DeepPartial<IBuild>;
    readonly measurements?: Readonly<Partial<Record<Model, Readonly<Partial<Record<Dimension, number>>>>>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a four-wheeled road car standing at `Y = 0` under its wheelbase centre, facing `+Z`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCarPart(params);
  }
}
