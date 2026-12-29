import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieMotionSpatialPath,
  IAutoMoviePart,
  IAutoMoviePartFrame,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { RIDE_PLATFORM } from "../internal/environment-declaration/RIDE_PLATFORM";
import { RIDE_RAIL } from "../internal/environment-declaration/RIDE_RAIL";
import { declareEnvironmentRide } from "../internal/environment-declaration/declareEnvironmentRide";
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

  /** A replaceable part, registered `part-model` reference, or explicit use in a ride assembly. */
  export type IRidePartSlot =
    | IAutoMoviePart
    | IAutoMovieCompilerReference<"part-model">
    | IAutoMoviePartUse;

  /** One ride car positioned along a tracked ride space. */
  export interface IRideCarPlacement {
    /** Literal occurrence identifier unique among ride cars (referenced by `IAutoMovieStagingBody.replaces`). */
    readonly id: string;

    /** Replaceable car part or `part-model` reference; defaults to `AutoMovieArchetypeCoasterCar.part()`. */
    readonly part?: IRidePartSlot;

    /** Site that runs on the way. A supplied car without a site runs on its origin. */
    readonly running?: string;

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
