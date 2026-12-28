import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionSpatialPath,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { RIDE_PLATFORM } from "../internal/environment-declaration/RIDE_PLATFORM";
import { RIDE_RAIL } from "../internal/environment-declaration/RIDE_RAIL";
import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
import { COASTER_CAR_BUILD } from "../internal/ride-vehicles/COASTER_CAR_BUILD";
import { COASTER_CAR_COLORS } from "../internal/ride-vehicles/COASTER_CAR_COLORS";
import { coasterCarEnvironmentRideArchetype } from "../internal/ride-vehicles/coasterCarEnvironmentRideArchetype";
import { declareCoasterCarPart } from "../internal/space-templates/declareCoasterCarPart";
import { declareTrackedRideSpace } from "../internal/space-templates/declareTrackedRideSpace";

/** An amusement ride on a banked track: its cars, rails and waiting platforms. */
export namespace AutoMovieArchetypeEnvironmentRide {
  /** A track with its first car, whose fields stand beside it, and its train. */
  export interface ITrack {
    /** The centre line at the rails' top, its banking as `tilt`. */
    readonly path: IAutoMovieMotionSpatialPath;

    /** Id of the first car's level `surface` site over which a rider boards. */
    readonly boarding: string;

    /**
     * Metres along the path at which the first car stands.
     *
     * @minimum 0
     */
    readonly rest: number;

    /**
     * Metres along the path of each stop of the first car. Stops at one place, such
     * as the start and the end of a closed track, share a platform.
     */
    readonly stops: Readonly<Record<string, number>>;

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

  /** One more car of a ride. A car that serves stops must name its boarding site. */
  export type ITrainCar =
    | (ITrainCarBase & {
        /** Id of its level `surface` site over which a rider boards. */
        readonly boarding: string;

        /**
         * Metres along the path at which this car stops, by station name, distinct
         * from the other cars' names.
         */
        readonly stops: Readonly<Record<string, number>>;
      })
    | (ITrainCarBase & {
        /** Optional boarding site when this car serves no station. */
        readonly boarding?: string;

        /** Absent when this car serves no station. */
        readonly stops?: undefined;
      });

  /** The rails; what is absent is {@link RAIL}'s. */
  export interface IRail {
    /**
     * Distance between the rails' centre lines, metres, wider than one rail.
     *
     * @exclusiveMinimum 0
     */
    readonly gauge: number;

    /**
     * Width of one rail, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Height of one rail, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;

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
  export interface IPlatform {
    /**
     * Length along the track, metres, and never shorter than the boarding site.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Width beside the car, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Thickness of the deck, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly thickness: number;

    /**
     * Distance between a car's threshold and the platform, metres.
     *
     * @minimum 0
     */
    readonly gap?: number;

    /** Its faces. */
    readonly finish?: IAutoMovieEnvironmentFinish;
  }

  /** Common fields of any additional car in a ride's train. */
  interface ITrainCarBase {
    /** Id, unique among the cars, and none of `track`, `stops` and `walls`. */
    readonly id: string;

    /** The car, its origin on the path, `+Z` along it and `+Y` off the rails. */
    readonly model: IAutoMovieEnvironmentModelSource;

    /**
     * Metres along the path at which it stands.
     *
     * @minimum 0
     */
    readonly rest: number;
  }

  /** The rails' drawing and finish where the author states none, authored. */
  export const RAIL: Readonly<Required<Pick<IRail, "segments" | "finish">>> =
    RIDE_RAIL;

  /** The platforms' gap, an estimate, and finish where the author states none. */
  export const PLATFORM: Readonly<Required<Pick<IPlatform, "gap" | "finish">>> =
    RIDE_PLATFORM;

  /**
   * The car's contacts and joints: its seat, facing +Z, its level threshold on +X,
   * and of a car with a lap bar the bar's grip `restraintBar` and its hinge
   * `restraint`, which turns from the rider's lap to over the car's front. Shut, it
   * is held until the channel `restraintRelease` is above 0.
   */
  export type CarAffordance = "seat" | "boarding" | "restraint" | "restraintBar";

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
  export interface ICarPartParams extends ICar {
    /** Replaceable wheel part exposing `hub` (incoming) and `tread` ports. */
    readonly wheel?: IRidePartSlot;

    /** Replaceable seat part exposing `mount` (incoming) port and `seat` site. */
    readonly seat?: IAutoMoviePart;

    /** Replaceable lap-bar restraint part exposing `pivot` (incoming) port and `grip` site. */
    readonly restraintPart?: IAutoMoviePart;
  }

  /** One ride car positioned along a tracked ride space. */
  export interface IRideCarPlacement {
    /** Literal occurrence identifier unique among ride cars (referenced by `IAutoMovieStagingBody.replaces`). */
    readonly id: string;

    /** Replaceable car part or `part-model` reference; defaults to `coasterCarPart()`. */
    readonly part?: IRidePartSlot;

    /** Rest pose frame of this car in the ride space's local frame. */
    readonly frame: IAutoMoviePartFrame;

    /**
     * Rest distance along the ride's spatial path in metres.
     *
     * @minimum 0
     */
    readonly rest: number;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** One waiting platform station positioned in a tracked ride space. */
  export interface IRideStationPlacement {
    /** Literal station identifier, placed under `stops/<id>`. */
    readonly id: string;

    /** Metres along the track where a car waits beside this platform. Omit for a deck alone. */
    readonly at?: number;

    /** Platform center frame in the ride space's local frame. */
    readonly frame: IAutoMoviePartFrame;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Input composing a tracked amusement ride as a reusable `IAutoMoviePartSpace`. */
  export interface ITrackedRideSpaceProps {
    /** Literal identifier of the ride space declaration. */
    readonly id: string;

    /** Banked spatial path describing the ride route. */
    readonly path: IAutoMovieMotionSpatialPath;

    /** Rail cross-section and gauge parameters. */
    readonly rail: IRail;

    /** Waiting platform dimensions and finish. */
    readonly platform: IPlatform;

    /** Named ride cars placed once each in `places` for single-ownership staging replacement. */
    readonly cars: readonly IRideCarPlacement[];

    /** Optional waiting station platforms placed under `stops/<id>`. */
    readonly stations?: readonly IRideStationPlacement[];

    /** Optional base environment layout (such as terrain or a station building). */
    readonly layout?: IAutoMovieEnvironmentDeclaration;

    /** Additional placements in the ride space. */
    readonly places?: readonly IAutoMoviePartPlacement[];

    /** Optional opening installations consuming bare openings in `layout`. */
    readonly openings?: readonly IAutoMoviePartOpening[];

    /** Optional nested child spaces (such as station interiors). */
    readonly children?: readonly IAutoMoviePartSpace.IChild[];

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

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
    location: IAutoMovieCompilerLocation | undefined,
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
   * `<car>/<affordance id>`. Each stop's anchor, `stops/<stop>`, is the edge of its
   * car held at the stop, over which a rider leaves it. The compiled environment's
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

  /**
   * Declare a single-seat amusement coaster car as a composable `IAutoMoviePartAssembly`.
   *
   * Exposes `base` at track height (`y = 0`), `seat` (+Z) and `boarding` (+X) sites,
   * four independent wheel hinges with declared rail contact bands, and an optional
   * latched `restraint` lap bar with `restraintRelease` channel and `restraintBar` grip.
   */
  export function coasterCarPart(
    params?: ICarPartParams,
  ): IAutoMoviePartAssembly {
    return declareCoasterCarPart(params);
  }

  /**
   * Compose a tracked amusement ride as a reusable `IAutoMoviePartSpace`.
   *
   * Places each ride car once by literal `id` so a staged body targeting that
   * occurrence via `replaces` suppresses its static obstacle cleanly.
   */
  export function trackedRideSpace(
    input: ITrackedRideSpaceProps,
  ): IAutoMoviePartSpace {
    return declareTrackedRideSpace(input);
  }
}
