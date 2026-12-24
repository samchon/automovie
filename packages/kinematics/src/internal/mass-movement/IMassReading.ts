/**
 * Where the parts of a mass are at one second.
 *
 * Each part has twelve numbers: its centre in the world, then its three principal axes.
 */
export interface IMassReading {
  /** The numbers, metres for the centres. */
  readonly values: Float64Array;

  /** Their rates per second. */
  readonly rates: Float64Array;
}
