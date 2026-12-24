import type { IAutoMovieQuaternion } from "@automovie/interface";

/** A frame that follows a way. */
export interface IFollower {
  /** From the frame's left, upright and forward axes to its own. */
  readonly own: IAutoMovieQuaternion;

  /** Whether it goes backward at a parameter, so that it faces against the way. */
  readonly backward: (at: number) => boolean;

  /** Least sine of the angle between the way and its up direction. */
  readonly least: number;
}
