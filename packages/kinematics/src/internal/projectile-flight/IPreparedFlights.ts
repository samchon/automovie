import type {
  IAutoMovieMotionPropLaunch,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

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
  read(instant: Reader.IInstant): readonly Reader.IFlight[];
}
