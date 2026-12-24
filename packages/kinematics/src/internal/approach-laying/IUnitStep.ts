/** The eased step of one peak as a curve over the share of its time. */
export interface IUnitStep {
  /** Share at which it is fastest. */
  readonly peak: number;

  /** 0, both bends and 1. */
  readonly times: Float64Array;

  /** Four coefficients for each of its three pieces. */
  readonly coefficients: Float64Array;

  /** The least share at which a target is met with speed. */
  readonly low: number;
}
