import { prepareSweepAndPrune } from "../../internal/spatial-search/prepareSweepAndPrune";

/**
 * Broad-phase overlap of axis-aligned boxes, the candidate pairs a narrow
 * phase then measures.
 *
 * Modeled on FCL's `BroadPhaseCollisionManager` and Bullet's
 * `btBroadphaseInterface`: prepare the manager once for a set of boxes, then
 * sweep their current bounds at each sample and receive the overlapping
 * pairs through a callback.
 */
export namespace AutoMovieCoreBroadPhase {
  /**
   * Prepare a sort-and-sweep over a fixed number of boxes.
   *
   * Each sweep sorts the boxes along the axis whose least coordinates spread
   * widest, as FCL's `SSaPCollisionManager` does, and keeps each axis' order
   * between sweeps, as Bullet's `btAxisSweep3` does, so boxes that move
   * little sort in about linear time. Two boxes overlap when every pair of
   * their extents overlaps, bounds included.
   *
   * Per sweep: one scan of the boxes, one insertion pass, and one visit per
   * box and per later box starting within its extent on the swept axis.
   *
   * @param count The number of boxes every sweep reads.
   * @returns The sweep of one sample's boxes, six numbers a box (the least
   *   x, y and z, then the greatest), calling `meet` once for each two that
   *   overlap with the lesser index first.
   */
  export function prepareSweep(
    count: number,
  ): (bounds: Float64Array, meet: (one: number, other: number) => void) => void {
    return prepareSweepAndPrune(count);
  }
}
