/*
 * The crank's correction toward a parked pedal over the revolution before a
 * corner.
 */
export interface IVehiclePark {
  /*
   * The correction's first second.
   */
  start: number;

  /*
   * Its last second, out of the interval.
   */
  end: number;

  /*
   * The correction, degrees.
   */
  delta: number;
}
