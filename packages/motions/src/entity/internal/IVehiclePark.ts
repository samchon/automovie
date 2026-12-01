/*
 * The crank's correction toward a parked pedal over the revolution before a
 * corner.
 */
export interface IVehiclePark {
  /*
   * The correction's first second.
   */
  from: number;

  /*
   * Its last second.
   */
  to: number;

  /*
   * The correction, degrees.
   */
  delta: number;
}
