/** One sampled angle and its strictly increasing sparse displacements. */
export interface IImplicitInBetweenSample {
  readonly angle: number;
  readonly vertices: Int32Array;
  readonly shifts: Float64Array;
}
