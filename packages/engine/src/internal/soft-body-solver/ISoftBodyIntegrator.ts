import type {
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyObserver,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

/** A run of the shared fixed-step integrator. */
export interface ISoftBodyIntegrator {
  readonly step: number;
  read(): IAutoMovieSoftBodyState;
  advance(
    boundary: IAutoMovieSoftBodyBoundarySample | null,
    observer: IAutoMovieSoftBodyObserver | null,
    keepPrevious: boolean,
  ): void;
  rewind(): void;
}
