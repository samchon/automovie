import type { ICrutchStairsFlightMove } from "./ICrutchStairsFlightMove";

/**
 * The climb's resolved shape and clock.
 */
export interface ICrutchStairsFlightClimb {
  /**
   * +1 going up, -1 going down.
   */
  sign: number;

  /**
   * Each riser's height, metres.
   */
  riser: number;

  /**
   * Each tread's depth, metres.
   */
  tread: number;

  /**
   * The first nosing's distance ahead of the toes, metres.
   */
  start: number;

  /**
   * Seconds before the first step: the hands take the grips.
   */
  ready: number;

  /**
   * Seconds each step takes.
   */
  step: number;

  /**
   * Each crutch move.
   */
  moves: readonly ICrutchStairsFlightMove[];
}
