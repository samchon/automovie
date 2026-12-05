/**
 * The crank's correction toward a parked pedal over the revolution before a
 * corner.
 */
export interface IVehiclePark {
  /**
   * The uncorrected crank angle at which the correction starts, degrees.
   */
  start: number;

  /**
   * The uncorrected crank angle at which the correction reaches its end.
   */
  end: number;

  /**
   * The correction, degrees.
   */
  delta: number;
}
