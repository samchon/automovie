import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { COASTER_CAR_BUILD } from "../../../internal/ride-vehicles/COASTER_CAR_BUILD";
import { COASTER_CAR_COLORS } from "../../../internal/ride-vehicles/COASTER_CAR_COLORS";
import { coasterCarEnvironmentRideArchetype } from "../../../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";
import { declareCoasterCarPart } from "../../../internal/ride-vehicles/declareCoasterCarPart";

/** Vehicles that follow a track by a running site at rail height. */
export namespace AutoMovieArchetypeCoasterCar {
  /**
   * The car's contacts and joints: its seat, facing +Z, its level threshold on +X,
   * and of a car with a lap bar the bar's grip `restraintBar` and its hinge
   * `restraint`, which turns from the rider's lap to over the car's front. Shut, it
   * is held until the channel `restraintRelease` is above 0.
   */
  export type CarAffordance = "running" | "seat" | "boarding" | "restraint" | "restraintBar";

  /**
   * The car's sizes, metres: `width` and `length` over all; `floorHeight`, the
   * floor's top over the track; `seatWidth`, `seatDepth` and `seatHeight` over the
   * floor; `backHeight` over the seat; `seatAside`, how far the seat stands from
   * the car's middle toward -X, away from the way in, negative toward it;
   * `panelHeight`, the front's and the far side's over the floor; `boardingDepth` along the car;
   * `wheelDiameter` and `wheelWidth`, whose wheels roll on the rails under the
   * floor's edges; and `lapHeight`, a lap bar's middle over the seat.
   */
  export type CarDimension =
    | "width"
    | "length"
    | "floorHeight"
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "backHeight"
    | "seatAside"
    | "panelHeight"
    | "boardingDepth"
    | "wheelDiameter"
    | "wheelWidth"
    | "lapHeight";

  /** What an author states of a coaster car; a size left out is an estimate. */
  export interface ICar extends Partial<Record<CarDimension, number>> {
    /**
     * Mass of the empty car, kilograms. Without it the car is drawn alone and
     * takes no part in a contact.
     *
     * @exclusiveMinimum 0
     */
    mass?: number;

    /** Gives the car a lap bar, which rests closed. */
    restraint?: boolean;

    /** How the car is built, over {@link CAR_BUILD}. */
    build?: Partial<ICarBuild>;

    /** What differs from {@link CAR_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<CarColored, string>>>;
  }

  /** How a coaster car is built, metres unless stated. */
  export interface ICarBuild {
    /** Thickness of the floor, of the far side's panel, of the seat's back and of the front. */
    floor: number;
    panel: number;
    back: number;
    front: number;

    /** The seat's middle behind the car's, and the way in's ahead of it. */
    seatBehind: number;
    boardingAhead: number;

    /** Width of the threshold that a foot steps on. */
    threshold: number;

    /** The chassis' height over the track. */
    ground: number;

    /** The room beside a wheel and between it and the floor. */
    wheelRoom: { beside: number; above: number };

    /** Between the axles, as a share of the length. */
    wheelbase: number;

    /** Radius of an axle and of a lap bar. */
    bar: number;

    /**
     * Where a lap bar's arms turn: beside the seat and ahead of its front edge,
     * how far they lean back over the rider, and how far they turn, degrees.
     */
    lap: { beside: number; ahead: number; over: number; turn: number };
  }

  /** The build of a car whose author states none; all of it is estimated. */
  export const CAR_BUILD: Readonly<ICarBuild> = COASTER_CAR_BUILD;

  /**
   * The parts of a car that have a color of their own:
   *
   * - `shell`: the chassis, the floor and the panels.
   * - `upholstery`: the seat, its back and the lap bar's grip.
   * - `steel`: the axles and the lap bar's arms.
   * - `wheels`: their own.
   */
  export type CarColored =
    | "shell"
    | "upholstery"
    | "steel"
    | "wheels";

  /** The authored colors of a car whose author states none. */
  export const CAR_COLORS: Readonly<Record<CarColored, string>> = COASTER_CAR_COLORS;

  /** A replaceable part, registered `part-model` reference, or explicit use in a ride assembly. */
  export type IRidePartSlot =
    | IAutoMoviePart
    | IAutoMovieCompilerReference<"part-model">
    | IAutoMoviePartUse;

  /** Parameters declaring a single-seat coaster car as a composable `IAutoMoviePartAssembly`. */
  export type ICarPartParams = ICar & (
    | { readonly wheel?: undefined }
    | {
        /** Replacement wheel with hub and tread ports on the axle at its centre. */
        readonly wheel: IRidePartSlot;
        /** Diameter and axial width in metres for the axle and rail contact. */
        readonly wheelDiameter: number;
        readonly wheelWidth: number;
      }
  ) & {
    /** Replacement lap bar exposing a pivot port and grip site. */
    readonly restraintPart?: IRidePartSlot;
  } & (
    | { readonly seat?: undefined }
    | {
        /** Replacement seat exposing a mount port and seat site. */
        readonly seat: IRidePartSlot;
        readonly restraint?: false;
      }
    | {
        /** A supplied bar needs the cushion depth to place its pivot. */
        readonly seat: IRidePartSlot;
        readonly seatDepth: number;
        readonly restraintPart: IRidePartSlot;
      }
    | {
        /** The stock lap bar fits around these dimensions of the replacement cushion in metres. */
        readonly seat: IRidePartSlot;
        readonly seatDepth: number;
        readonly seatWidth: number;
        readonly seatHeight: number;
      }
  );

  /**
   * Make a single-seat amusement ride car with a level side threshold.
   *
   * The origin is at track height, on which its four wheels stand. The car faces
   * +Z, its threshold is on +X and its seat faces +Z. A production can substitute
   * another admitted carriage while leaving the path unchanged.
   *
   * @param id Model identity, defaulting to coaster-car.
   * @param car The car's sizes, mass and restraint.
   * @returns A model declaration with seat and boarding sites.
   */
  export function create(
    location: IAutoMovieCompilerLocation | undefined,
    id?: string,
    car: ICar = {},
  ): IAutoMovieModelDeclaration<CarAffordance, CarDimension> {
    return coasterCarEnvironmentRideArchetype(location, id, car);
  }

  /**
   * Declare a single-seat amusement coaster car as a composable `IAutoMoviePartAssembly`.
   *
   * Exposes `base` at track height (`y = 0`), `seat` (+Z) and `boarding` (+X) sites,
   * four independent wheel hinges with declared rail contact bands, and an optional
   * latched `restraint` lap bar with `restraintRelease` channel and `restraintBar` grip.
   * The part latch frees the hinge from a release share of 0.5 through 1.
   */
  export function part(
    params?: ICarPartParams,
  ): IAutoMoviePartAssembly {
    return declareCoasterCarPart(params);
  }
}
