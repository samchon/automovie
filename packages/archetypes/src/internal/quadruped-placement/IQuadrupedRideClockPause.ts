/**
 * One admitted hoof-clock window and its start on the moving clock.
 */
export interface IQuadrupedRideClockPause {
  /**
   * Film second the window starts.
   */
  start: number;
  /**
   * Seconds the hoof clock falls behind over it.
   */
  duration: number;
  /**
   * Film seconds it lasts.
   */
  over: number;
  /**
   * Its start on the moving clock.
   */
  moving: number;
}
