import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * The weight of another body on one that bears it. It acts at the mass centre of
 * the other body, so the bearer balances for both.
 */
export interface IBodyLoad extends IAutoMovieMotionInterval {
  /** The body that is borne. It is solved together with its bearer. */
  readonly performer: string;
  /**
   * Kilograms of it that rest on this bearer, with what the borne body carries.
   * Several bearers of one body each state their own part.
   */
  readonly mass: number;
}
