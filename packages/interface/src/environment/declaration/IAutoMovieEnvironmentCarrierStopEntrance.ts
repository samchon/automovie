import type { IAutoMovieEnvironmentCarrierStopBase } from "./IAutoMovieEnvironmentCarrierStopBase";

/** A stop served through a named entrance and its paired controls. */
export interface IAutoMovieEnvironmentCarrierStopEntrance extends IAutoMovieEnvironmentCarrierStopBase {
  readonly type: "entrance";

  /** Literal entrance key on each serving car. A site of the same name cannot supply a missing entrance. */
  readonly entrance: string;

  readonly site?: never;
}
