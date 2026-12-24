import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One oar as it is built and rigged. Every point is in the hull's rest frame,
 * metres, with every link at zero and still water at `y = 0`. How far each link
 * turns is its joint's limit in the entity's rig.
 *
 * It states no angle for a depth: where the blade is covered, meets the water or
 * clears it follows from these points and belongs to the stroke.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export interface IAutoMovieVehicleOar<Link extends string = string> {
  /**
   * The link that sweeps it about the oarlock's upright, positive with the blade
   * toward the bow, 0 square to the boat.
   */
  sweep: Link;

  /** The link that raises and dips it at the oarlock, positive raising the blade. */
  dip: Link;

  /**
   * The link that turns the blade about the loom: 0 square to the water, its
   * greatest value flat. An oar that does not feather when absent.
   */
  feather?: Link;

  /** The oarlock's pivot. */
  lock: IAutoMovieVector3;

  /** The middle of the hand's grip. */
  handle: IAutoMovieVector3;

  /**
   * The grip's length along the loom, metres.
   *
   * @exclusiveMinimum 0
   */
  grip: number;

  /** The blade, a flat board along the loom. */
  blade: IAutoMovieVehicleOar.IBlade;
}

/** Parts of {@link IAutoMovieVehicleOar}. */
export namespace IAutoMovieVehicleOar {
  /** An oar's blade. */
  export interface IBlade {
    /** The middle of its outer edge. */
    tip: IAutoMovieVector3;

    /**
     * Length along the loom, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Size across the loom, upright while the blade is square, metres.
     *
     * @exclusiveMinimum 0
     */
    depth: number;

    /**
     * Thickness through its face, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;
  }
}
