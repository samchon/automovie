import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentRideCar,
  IAutoMovieModelDeclaration,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

import { RIDE_PLATFORM } from "../internal/environment-declaration/RIDE_PLATFORM";
import { RIDE_RAIL } from "../internal/environment-declaration/RIDE_RAIL";
import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
import { COASTER_CAR_BUILD } from "../internal/ride-vehicles/COASTER_CAR_BUILD";
import { coasterCarEnvironmentRideArchetype } from "../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";

/** An amusement ride on a banked track: its cars, rails and waiting platforms. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /** A track with its first car, whose fields stand beside it, and its train. */
  export interface ITrack extends Omit<
    IAutoMovieTrackedRide,
    "car" | "rail" | "platform"
  > {
    /**
     * Id of the first car.
     *
     * @default "carrier"
     */
    readonly id?: string;

    /** The first car, a declaration or a shared reference in the same module. */
    readonly car: IAutoMovieEnvironmentModelSource;

    /** The cars beside the first, each resting at its own distance; none when absent. */
    readonly train?: readonly ITrainCar[];

    /** The two rails under the cars. */
    readonly rail: IRail;

    /** The platform at every station. */
    readonly platform: IPlatform;
  }

  /** One more car of a ride. It may have the model of another. */
  export interface ITrainCar extends IAutoMovieEnvironmentRideCar {
    /**
     * Metres along the path at which this car stops, by station name, distinct
     * from the other cars' names. A car that serves no station has none.
     */
    readonly stops?: Readonly<Record<string, number>>;
  }

  /** The rails; what is absent is {@link RAIL}'s. */
  export interface IRail extends IAutoMovieTrackedRide.IRail {
    /**
     * Straight lengths drawn from each point of the path to the next.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments?: number;

    /** Its faces. */
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** A platform; what is absent is {@link PLATFORM}'s. */
  export interface IPlatform extends IAutoMovieTrackedRide.IPlatform {
    /**
     * Distance between a car's threshold and the platform, metres.
     *
     * @minimum 0
     */
    readonly gap?: number;

    /** Its faces. */
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** The rails' drawing and finish where the author states none, authored. */
  export const RAIL: Readonly<Required<Pick<IRail, "segments" | "finish">>> =
    RIDE_RAIL;

  /** The platforms' gap and finish where the author states none, authored. */
  export const PLATFORM: Readonly<Required<Pick<IPlatform, "gap" | "finish">>> =
    RIDE_PLATFORM;

  /**
   * The car's contacts and joints: its seat, facing +Z, its level threshold on +X,
   * and of a car with a lap bar the bar's grip `restraintBar` and its hinge
   * `restraint`, which turns from the rider's lap to over the car's front.
   */
  export type CarAffordance = "seat" | "boarding" | "restraint" | "restraintBar";

  /**
   * The car's sizes, metres: `width` and `length` over all; `floorHeight`, the
   * floor's top over the track; `seatWidth`, `seatDepth` and `seatHeight` over the
   * floor; `backHeight` over the seat; `seatAside`, how far the seat stands from
   * the car's middle toward -X, which leaves the way in free; `panelHeight`, the
   * front's and the far side's over the floor; `boardingDepth` along the car;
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

  /** What an author states of a coaster car; a size left out is authored. */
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

    /** Color of the chassis, the floor and the panels, as `#rrggbb`. */
    shellColor: string;

    /** Color of the seat, its back and the lap bar's grip. */
    upholsteryColor: string;

    /** Color of the axles and the lap bar's arms. */
    steelColor: string;

    /** Color of the wheels. */
    wheelColor: string;
  }

  /** The build of a car whose author states none; all of it is authored. */
  export const CAR_BUILD: Readonly<ICarBuild> = COASTER_CAR_BUILD;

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
  export function coasterCar(
    location: IAutoMovieCompilerLocation,
    id?: string,
    car: ICar = {},
  ): IAutoMovieModelDeclaration<CarAffordance, CarDimension> {
    return coasterCarEnvironmentRideArchetype(location, id, car);
  }

  /**
   * Declare a track, its cars and its waiting platforms for the environment
   * compiler.
   *
   * Each car stands at its rest distance under its id, the first as `carrier`
   * unless `id` says otherwise, and its contacts are the anchors
   * `<car>/<affordance id>`. Each stop's anchor, `stops/<stop>`, is the boarding
   * threshold of its car held at the stop. The compiled environment's
   * `tracks` gives the path and the distances on it to the motion that carries
   * the cars; the differences of their rest distances keep a train together.
   *
   * @param input Path, rigid car with a named threshold and rider contact, rest
   *   distance and named stops.
   * @returns The ride declaration. The environment compiler reports invalid
   *   geometry.
   */
  export function trackedRide(
    input: ITrack,
  ): ReturnType<typeof declareEnvironmentRide> {
    return declareEnvironmentRide(input);
  }
}
