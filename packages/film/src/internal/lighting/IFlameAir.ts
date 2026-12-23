import type { IAutoMovieQuaternion } from "@automovie/interface";

/** The air at a flame, in the frame where the gas rises along +Y. */
export interface IFlameAir {
  /** Gravity as a multiple of standard gravity. */
  readonly gravity: number;
  /** Turns +Y to the direction in which the gas rises in the world. */
  readonly rotation: IAutoMovieQuaternion;
  /** Wind across the rise, metres per second along local X and Z. */
  readonly east: number;
  readonly south: number;
}
