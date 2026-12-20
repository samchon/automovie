import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProjectileState,
} from "@automovie/interface";

export interface ITrajectory {
  readonly interactions: readonly Reader.IInteraction[];
  read(instant: Reader.IInstant): IAutoMovieProjectileState;
}
