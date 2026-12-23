import type { ILevelSide } from "./ILevelSide";
import type { ILoadPlace } from "./ILoadPlace";

/** The places on a level plane through which contacts can bear the whole load. */
export interface ILoadRegion {
  /** Whether there is any such place. */
  readonly bears: boolean;

  /**
   * Counter-clockwise in x and z. A point has four sides, a line two and its two ends,
   * and a region without an end only those that bound it.
   */
  readonly sides: readonly ILevelSide[];

  /** Counter-clockwise in x and z. */
  readonly corners: readonly ILoadPlace[];
}
