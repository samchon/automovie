import type { IAutoMovieVector3 } from "@automovie/interface";

/** The common mass of some bodies at one second. */
export interface IMassState {
  /** Kilograms. */
  readonly mass: number;

  /** Its centre in the world, metres. */
  readonly centre: IAutoMovieVector3;

  /** Metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** Angular momentum about the centre, kg m squared per second. */
  readonly turning: IAutoMovieVector3;
}
