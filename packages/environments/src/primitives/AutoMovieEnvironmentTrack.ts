import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentCarrierSection,
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentModelSource,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "./AutoMovieEnvironmentFixture";
import { declareCarrier } from "../internal/primitives/declareCarrier";
import { declareRideSection } from "../internal/primitives/declareRideSection";
import { declareTrackedRideSpace } from "../internal/primitives/declareTrackedRideSpace";

export namespace AutoMovieEnvironmentTrack {
  /** A rail pair named `track`. The compiler sweeps it along the supplied way. */
  export function section(input: IRail): IAutoMovieEnvironmentCarrierSection.IPaired {
    return declareRideSection(input);
  }

  /** The rails; what is absent is AutoMovieEnvironmentDefaults.RAIL's. */
  export interface IRail extends IAutoMovieEnvironmentCarrierSection.IPair {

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

  export interface ICar extends Omit<IAutoMovieEnvironmentCarrierCar, "model"> {
    /** The vehicle whose running site meets the specified stop or distance. */
    readonly model: AutoMovieEnvironmentFixture.Source | IAutoMovieEnvironmentModelSource;
  }

  export interface IProps extends Omit<IAutoMovieEnvironmentCarrier, "type" | "cars"> {
    readonly cars: readonly ICar[];
  }

  /** Lay rails and stops along one way and locate each supplied car by its running site. */
  export function carrier(props: IProps): IAutoMovieEnvironmentCarrier {
    return declareCarrier(props);
  }

  export interface ITrackedCar {
    readonly name: string;
    readonly part: AutoMovieEnvironmentFixture.Source;
    /** The name of a way in this space. */
    readonly way: string;
    /** Distance along the way in metres. */
    readonly rest: number;
    /** Running site on the car. Absent, the origin lies on the way. */
    readonly site?: string;
    /** Authored source location carried for diagnostics. */
    readonly location?: IAutoMovieCompilerLocation;
  }

  export interface ITrackedRide {
    readonly id: string;
    /** Each stop names its platform by the placement's literal name. */
    readonly ways: readonly IAutoMoviePartSpace.IWay[];
    readonly cars: readonly ITrackedCar[];
    /**
     * Use `atStop` to line a platform up with a car at a stop, so that it moves
     * with the stop. Use a frame for one that stands by itself.
     */
    readonly platforms: readonly (IAutoMoviePartPlacement.IFramed | IAutoMoviePartPlacement.IAtStop)[];
  }

  /** Run supplied cars on named ways with fixed platforms at the stops. */
  export function trackedRideSpace(props: ITrackedRide): IAutoMoviePartSpace {
    return declareTrackedRideSpace(props);
  }
}
