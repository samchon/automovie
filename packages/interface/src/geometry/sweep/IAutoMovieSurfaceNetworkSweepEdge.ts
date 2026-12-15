import type { IAutoMovieSurfaceNetwork } from "../surface/IAutoMovieSurfaceNetwork";

/**
 * The straight line between two points of a sweep's `(u, v)` domain, sampled
 * evenly in the domain. `v` may run past 1 or below 0 to cross the sweep's
 * seam.
 */
export interface IAutoMovieSurfaceNetworkSweepEdge {
  /** Discriminator. */
  type: "sweep";

  /** Name of the sweep. */
  sweep: string;

  /** Start, `u` from 0 to 1. */
  from: IAutoMovieSurfaceNetwork.IDomainPoint;

  /** End, `u` from 0 to 1. */
  to: IAutoMovieSurfaceNetwork.IDomainPoint;

  /** Segments by tier, positive integers. */
  segments: IAutoMovieSurfaceNetwork.ICounts;
}
