/** A projected vertex with its source index and face-plane coordinates. */
export interface IPhysicalHullPlanarPoint {
  /** Index into the source points, unchanged by projection or sorting. */
  index: number;

  /** Dot product on the first in-plane unit axis. */
  x: number;

  /** Dot product on the second in-plane unit axis. */
  y: number;
}
