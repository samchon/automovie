/**
 * The unknown numbers of one body at one second with their rates, in the order in
 * which they get curves: place, attitude, coordinates.
 */
export interface IPoseState {
  readonly values: Float64Array;
  readonly rates: Float64Array;
}
