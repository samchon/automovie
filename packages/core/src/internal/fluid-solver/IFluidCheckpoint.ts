/**
 * The fluid state that carries from one fixed step into the next. Every other
 * array of a replay is written before it is read within one step.
 */
export interface IFluidCheckpoint {
  readonly depth: Float64Array;
  readonly velocityX: Float64Array;
  readonly velocityZ: Float64Array;
  sourceVolume: number;
  drainVolume: number;
  outflowVolume: number;
}
