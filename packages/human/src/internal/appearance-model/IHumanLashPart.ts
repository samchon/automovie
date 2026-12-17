import type { IAutoMovieMesh } from "@automovie/interface";

/** One side's lashes as a skinned mesh. */
export interface IHumanLashPart {
  /** Tubes on the body's palette, with one shape per body shape that moves them. */
  readonly mesh: IAutoMovieMesh;

  /**
   * Largest share of a root's joint weight beyond the body's influences per
   * vertex. It is redistributed over the joints that remain.
   *
   * @minimum 0
   */
  readonly dropped: number;
}
