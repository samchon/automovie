/**
 * A stretch a chain drive's crank stands still, and the crank angle it parks
 * at.
 */
export interface IVehicleWindow {
  /**
   * The stretch's first second.
   */
  start: number;

  /**
   * Its last second, out of the interval.
   */
  end: number;

  /**
   * The crank angle modulo 360 the outside pedal is down at; none for a coast.
   */
  target: number | null;
}
