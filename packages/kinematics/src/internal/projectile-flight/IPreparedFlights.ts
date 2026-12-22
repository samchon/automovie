import type {
  IAutoMovieMotionPropLaunch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

export interface IPreparedFlights {
  readonly releases: ReadonlyMap<string, {
    readonly launch: IAutoMovieMotionPropLaunch;
    readonly end: number;
    readonly dragSpeedBound?: number;
  }>;
  readonly launches: readonly {
    readonly performer: string;
    readonly action: string;
    readonly launch: IAutoMovieMotionPropLaunch;
  }[];
  readonly interactions: readonly Reader.IInteraction[];
  /** The film second at which each receiver meets its prop, by the launch that is played. */
  readonly meetings?: ReadonlyMap<NonNullable<IHumanAction["intercept"]>, number>;
  read(instant: Reader.IInstant): readonly Reader.IFlight[];
}
