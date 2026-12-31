import type {
  AutoMovieModelUnit,
  IAutoMovieEnvironmentCarrierFitting,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { ELEVATOR_CONSTANTS } from "../../internal/templates/AutoMovieArchetypeElevator/ELEVATOR_CONSTANTS";
import { declareElevatorLift } from "../../internal/templates/AutoMovieArchetypeElevator/declareElevatorLift";
import { declareElevatorPart } from "../../internal/templates/AutoMovieArchetypeElevator/declareElevatorPart";

const { ELEVATOR_BANDS, ELEVATOR_BUILD, ELEVATOR_COLORS, ELEVATOR_REFERENCE, ELEVATOR_UNITS } = ELEVATOR_CONSTANTS;

/** Declares a passenger elevator car with sliding doors, landing call station and optional floor panel. */
export namespace AutoMovieArchetypeElevator {
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Dimension = keyof typeof ELEVATOR_UNITS;
  export type Colored = keyof typeof ELEVATOR_COLORS;
  /** The slider of a front door leaf, counted from 2 behind the first leaf going to its side. */
  export type Leaf = "leftDoor" | "rightDoor" | `leftDoor${number}` | `rightDoor${number}`;

  /** The slider of a rear door leaf. */
  export type RearLeaf = "rearLeftDoor" | "rearRightDoor" | `rearLeftDoor${number}` | `rearRightDoor${number}`;

  /** One leaf of an elevator door. */
  export interface ILeaf {
    /** Share of the door's clear width that it covers; leaves of one door sum to 1. */
    readonly width: number;

    /** The side to which it slides: `left` is `+X`, `right` is `-X`. */
    readonly to: "left" | "right";
  }

  /** A riders' floor button, counted from 1 at the lowest floor. */
  export type FloorButton = `floorButton${number}`;

  export type Affordance =
    | FloorButton
    | Leaf
    | RearLeaf
    | "entrance"
    | "rearEntrance"
    | "inside"
    | "call";
  export const BUILD = ELEVATOR_BUILD;
  export const COLORS: Readonly<Record<Colored, string>> = ELEVATOR_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ELEVATOR_UNITS;
  export const REFERENCE = ELEVATOR_REFERENCE;
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> = ELEVATOR_BANDS;

  /** Riders' floor-button panel specification. */
  export interface IPanel {
    readonly floors: number;
    readonly lowest: number;
    readonly pitch: number;
    readonly button: number;
    readonly travel: number;
  }

  /** Accepted authoring inputs for an elevator car part. */
  export interface IPartParams extends Readonly<Partial<Record<Dimension, Measure>>> {
    readonly wall?: Measure;
    readonly leaf?: Measure;
    readonly aside?: Measure;
    readonly leaves?: readonly ILeaf[];
    readonly rear?: boolean;
    readonly panel?: IPanel;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }
  export type IInput = IPartParams;

  /** One way out of the car of a lift. */
  export interface ILiftEntrance {
    readonly site: "entrance" | "rearEntrance";
    readonly joints: readonly (Leaf | RearLeaf)[];
    readonly doors: IAutoMovieEnvironmentOpeningFillModel;
  }

  /** The car, its landing doors and its call plate. */
  export interface ILift {
    readonly car: IAutoMoviePartAssembly;
    readonly entrances: Readonly<{ front: ILiftEntrance } & Partial<Record<"rear", ILiftEntrance>>>;
    readonly call: Omit<IAutoMovieEnvironmentCarrierFitting, "id">;
  }

  /** Declare a passenger elevator car and doors as a composable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareElevatorPart(params);
  }

  /** Declare the car, landing doors and call plate of one lift. */
  export function lift(
    params?: Omit<IPartParams, "id" | "detail">,
    _seed?: number,
  ): ILift {
    return declareElevatorLift(params, _seed);
  }
}
