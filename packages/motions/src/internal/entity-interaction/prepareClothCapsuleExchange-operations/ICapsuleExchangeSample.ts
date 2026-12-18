import type { IAutoMovieVector3 } from "@automovie/interface";

/** The completed cloth step and the prop's velocity leaving that step. */
export interface ICapsuleExchangeSample {
  /** Absolute completed step of the cloth's domain. */
  readonly step: number;

  /** World particle positions in metres, packed xyz in domain order. */
  readonly positions: readonly number[];

  /** World particle velocities in metres per second, in the same order. Pins read zero. */
  readonly velocities: readonly number[];

  /** The center of mass's world velocity for the next step, in metres per second. */
  readonly propVelocity: Readonly<IAutoMovieVector3>;
}
