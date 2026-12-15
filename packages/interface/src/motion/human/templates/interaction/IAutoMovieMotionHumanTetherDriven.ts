import type { IAutoMovieMotionHumanTether } from "./IAutoMovieMotionHumanTether";

/**
 * A length paid in by an articulation's travel: `metres - per × travel`,
 * never below zero.
 */
export interface IAutoMovieMotionHumanTetherDriven {
  /** The discriminant. */
  kind: "driven";

  /** The line out at the articulation's zero travel, metres. */
  metres: number;

  /** The prop and the articulation id whose travel pays the line in. */
  articulation: IAutoMovieMotionHumanTether.IEnd;

  /**
   * The line paid in per unit of the articulation's travel, metres per its
   * unit (per degree for a crank).
   */
  per: number;
}
