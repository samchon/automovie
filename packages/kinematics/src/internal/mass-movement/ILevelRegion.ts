import type { ILevelPoint } from "./ILevelPoint";
import type { ILevelSide } from "./ILevelSide";

/** A region on a level plane without a dent. */
export interface ILevelRegion {
  /** All that bounds it. */
  readonly sides: readonly ILevelSide[];

  /** Where two of its sides meet. */
  readonly corners: readonly ILevelPoint[];
}
