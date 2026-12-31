import type { IAutoMovieVector3 } from "@automovie/interface";

/** A turn over contacts that gains the turning speed of a flight before it, or loses it behind it, and eases angular acceleration at the unloaded edge. */
export interface IWindup {
  /** The second at which the flight begins or ends. */
  readonly edge: number;

  /** Whether it lies behind that second, or before it. */
  readonly sign: 1 | -1;

  /** Its seconds. */
  readonly length: number;

  /** The turning speed that the root lacks at that second, degrees per second in the world. */
  readonly lack: IAutoMovieVector3;

  /** Angular acceleration added at the flight edge so borne torque matches free flight, degrees per second squared in the world. */
  readonly accel: IAutoMovieVector3;
}
