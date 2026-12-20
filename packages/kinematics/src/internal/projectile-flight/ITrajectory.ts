import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProjectileState,
} from "@automovie/interface";

export interface ITrajectory {
  /** First-leg bound in metres per second when the launch uses drag. */
  readonly dragSpeedBound?: number;
  readonly interactions: readonly Reader.IInteraction[];
  read(instant: Reader.IInstant): IAutoMovieProjectileState;
}
