/**
 * One partition sound passes through on its way out of the room.
 *
 * Contributes `area * 10^(-transmissionLoss / 10)` to the composite
 * transmittance in `AutoMovieCoreAnalysis.acoustics`. A negative loss is
 * refused; a loss that underflows every partition's transmittance to zero turns
 * the composite loss into a gap.
 */
export interface IAutoMovieAcousticPartition {
  /** Stable partition identity, unique among the request's partitions. */
  id: string;

  /**
   * Area in m^2; finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  area: number;

  /**
   * Broadband sound reduction index in dB; finite, at or above zero.
   *
   * @minimum 0
   */
  transmissionLoss: number;
}
