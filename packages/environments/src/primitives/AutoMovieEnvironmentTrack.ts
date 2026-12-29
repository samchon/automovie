import { declareRideSection } from "../internal/primitives/declareRideSection";
import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";
import type {
  IAutoMovieEnvironmentCarrierSection,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentModelSource,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "./AutoMovieEnvironmentFixture";
import { declareCarrier } from "../internal/primitives/declareCarrier";
import { declareTrackedRideSpace } from "../internal/primitives/declareTrackedRideSpace";

export namespace AutoMovieEnvironmentTrack {
  /** A pair of rails swept along the supplied way. */
  export function section(input: IRail): IAutoMovieEnvironmentCarrierSection {
    return declareRideSection(input);
  }

  /** The rails; what is absent is AutoMovieEnvironmentDefaults.RAIL's. */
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
  }

  export interface ITrackedRide {
    readonly id: string;
    readonly ways: readonly IAutoMoviePartSpace.IWay[];
    readonly cars: readonly ITrackedCar[];
    readonly platforms: readonly IAutoMoviePartPlacement.IFramed[];
  }

  /** Run supplied cars on named ways with fixed platforms at the stops. */
  export function trackedRideSpace(props: ITrackedRide): IAutoMoviePartSpace {
    return declareTrackedRideSpace(props);
  }
}
