/** Private extrapolation for the next projected descent trial. */
export interface ISkirtPrediction {
  readonly order: number;
  readonly trial: Float64Array;
}
