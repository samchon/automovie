/*
 * The native root's sole periodic-clock, radial reparameterization and
 * target-clock2 owner.
 */
/**
 * A periodic new-P ordinate and a strictly monotone one-turn angular
 * coordinate.
 */
export interface IHumanRootPhaseClock {
  /**
   * New periodic ordinate and strictly monotone unwrapped phase at clock
   * radians.
   */
  at: (clock: number) => readonly [number, number];
  /**
   * Original-control clock recovered on the admitted one-turn phase branch.
   */
  clock: (phase: number) => number;
}
