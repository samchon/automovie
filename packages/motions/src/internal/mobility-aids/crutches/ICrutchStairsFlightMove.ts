/*
 * The crutch stair climb's flight and clock, shared by the law's plan and the
 * track the scene's crutch props read, so both derive every crutch frame and
 * tread from the same flight.
 */
/**
 * One crutch move: when it lifts and plants, and the level it leaves.
 */
export interface ICrutchStairsFlightMove {
  /**
   * Lift, seconds since the climb's start.
   */
  start: number;

  /**
   * Plant, seconds since the climb's start.
   */
  end: number;

  /**
   * The level left.
   */
  level: number;
}
