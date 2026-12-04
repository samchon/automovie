import type { IAutoMovieVector3 } from "@automovie/interface";

/** Pressure, travel and velocity relative to the entry's centre of mass. */
export interface IStaggerRecoveryPhaseState {
  p: IAutoMovieVector3;
  s: IAutoMovieVector3;
  v: IAutoMovieVector3;
}
