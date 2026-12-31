/** One sampled angle and its strictly increasing sparse displacements. */
export interface IImplicitInBetweenSample {
  readonly angle: number;
  readonly vertices: Int32Array;
  readonly shifts: Float64Array;

  /**
   * Greatest error, metres, between this sample and the next one, where the limit of samples
   * ended the bake above its tolerance. It is read at the angles between the two, or estimated
   * where a vertex starts to move between two read angles. `Infinity` where nothing was read
   * between the two. With a stated speed this is an upper bound over the span instead.
   * Absent when the applicable error is within tolerance.
   */
  readonly missed?: number;
}
