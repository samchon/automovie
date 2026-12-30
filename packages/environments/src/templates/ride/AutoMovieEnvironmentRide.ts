import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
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

import { declareEnvironmentRide } from "../../internal/templates/declareEnvironmentRide";
import { declareRideSpace } from "../../internal/templates/declareRideSpace";

/** Tracked vehicles and their stops. */
export namespace AutoMovieEnvironmentRide {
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
    readonly rail: AutoMovieEnvironmentTrack.IRail;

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


  /** A platform; what is absent is AutoMovieEnvironmentDefaults.PLATFORM's. */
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

  /** A replaceable part, registered `part-model` reference, or explicit use in a ride assembly. */
  export type IRidePartSlot =
    | IAutoMoviePart
    | IAutoMovieCompilerReference<"part-model">
    | IAutoMoviePartUse;

  /** One ride car positioned along a tracked ride space. */
  export interface IRideCarPlacement {
    /** Literal occurrence identifier unique among ride cars (referenced by `IAutoMovieStagingBody.replaces`). */
    readonly id: string;

    /** Car part or reference supplied by the caller. */
    readonly part: IRidePartSlot;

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
  export interface IFramedStation {
    /** The platform placement name is the single literal segment `stops/<id>`. */
    readonly id: string;

    /** Metres along the track where a car waits beside this platform. Omit for a deck alone. */
    readonly at?: number;

    /** Platform center frame in the ride space's local frame. */
    readonly frame: IAutoMoviePartFrame;

    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  export type IRideStationPlacement =
    | (IFramedStation & { readonly car?: never; readonly boarding?: never; readonly side?: never; readonly edge?: never; readonly gap?: never })
    | (Omit<IAutoMoviePartPlacement.IStopBinding, "way" | "stop"> & {
        readonly id: string;
        readonly at: number;
        readonly frame?: never;
        readonly location?: IAutoMovieCompilerLocation;
      });

  /** Input composing a tracked amusement ride as a reusable `IAutoMoviePartSpace`. */
  export interface ITrackedRideSpaceProps {
    /** Literal identifier of the ride space declaration. */
    readonly id: string;

    /** Banked spatial path describing the ride route. */
    readonly path: IAutoMovieMotionSpatialPath;

    /** Rail cross-section and gauge parameters. */
    readonly rail: AutoMovieEnvironmentTrack.IRail;

    /** A supplied deck or the dimensions and finish of a deck to declare. */
    readonly platform: IPlatform | { readonly part: IRidePartSlot; readonly gap?: number };

    /** Named ride cars placed once each in `places` for single-ownership staging replacement. */
    readonly cars: readonly IRideCarPlacement[];

    /** Each stop on way `track` names its platform by one literal segment `stops/<id>`. */
    readonly stations?: readonly IRideStationPlacement[];

    /**
     * Base layout for the terrain or station building. Its frame and entries
     * may refer to space quantities. Place nested spaces in `children`.
     */
    readonly layout?: IAutoMoviePartSpace.Layout;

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
    return declareRideSpace(input);
  }
}
