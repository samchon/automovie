import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A prop phase whose driver is either slip velocity or centre velocity. */
export interface IPhysicalPropRollPhase {
  /** Frame and rates at the phase boundary. */
  from: IAutoMovieMotionFrameSample;

  /** Initial velocity on which Coulomb drag acts. */
  driver: IAutoMovieVector3;

  /** Constant drive and opposing Coulomb acceleration. */
  pull: IAutoMovieVector3;
  brake: number;

  /** Centre acceleration independent of the driver. */
  coast: IAutoMovieVector3;

  /** Fraction of driver acceleration passed through to the centre. */
  carry: number;

  /** Angular rate as a function of centre velocity and elapsed time. */
  spin: (velocity: IAutoMovieVector3, t: number) => IAutoMovieVector3;
}
