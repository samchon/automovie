/*
 * A stretch a chain drive's crank stands still, and the crank angle it parks
 * at.
 */
export interface IVehicleWindow {
  /*
   * The stretch's first second.
   */
  from: number;

  /*
   * Its last second.
   */
  to: number;

  /*
   * The crank angle modulo 360 the outside pedal is down at; none for a coast.
   */
  target: number | null;
}
