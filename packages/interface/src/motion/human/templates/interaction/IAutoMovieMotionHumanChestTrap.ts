import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * Receive an incoming football on the sternum and take away its normal speed.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanChestTrap {
  /** The incoming loose ball with one spherical collider. */
  ball: string;

  /** The sternum contact on the ball's exterior, world metres. */
  point: IAutoMovieVector3;

  /**
   * Seconds from the action's start to contact, positive.
   *
   * @exclusiveMinimum 0
   */
  impact: number;

  /**
   * Seconds to return from contact to the entered stance, positive.
   *
   * @exclusiveMinimum 0
   */
  recovery: number;
}
