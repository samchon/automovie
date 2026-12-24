import type { IAutoMovieMotionHumanTether } from "./IAutoMovieMotionHumanTether";

/**
 * A length paid in by an articulation's travel: `metres - per × travel`,
 * never below zero.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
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
