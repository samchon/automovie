import type { ISpinSpread } from "./ISpinSpread";

/**
 * How far a frame can be over a span from what it is in the middle, each rounded up.
 *
 * All six are 0 for a frame that rests, and infinite where nothing bounds it.
 */
export interface IFrameSpread extends ISpinSpread {
  /** Of its origin, metres. */
  readonly position: number;

  /** Of the velocity of its origin, metres per second. */
  readonly velocity: number;

  /** Of the acceleration of its origin, metres per second squared. */
  readonly acceleration: number;
}
