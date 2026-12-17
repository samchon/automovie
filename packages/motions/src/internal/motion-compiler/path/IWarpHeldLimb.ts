import type { AutoMovieHumanLimb } from "@automovie/interface";

/** A limb that a part beneath holds in the world over a window. */
export interface IWarpHeldLimb {
  /** The held limb. */
  limb: AutoMovieHumanLimb;

  /** The second the hold begins. */
  start: number;

  /** The second it ends. */
  end: number;
}
