/** Pullback of dimensionless density onto the source chart. */
export interface IConstructionDifferential {
  readonly type: "differential";
  readonly density: number;
  /** Density change per millimetre of station. */
  readonly station: number;
  /** Density change per radian of phase. */
  readonly phase: number;
  /** Exact zero field gradient at unit density, without any tolerance test. */
  readonly stationaryThreshold: boolean;
}
