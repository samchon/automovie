/**
 * One linear thermal bridge along an assembly.
 *
 * Adds `linearTransmittance * length` W/K to the envelope's heat transfer and
 * bridge share. It is not attributed to its assembly's metrics or sample.
 */
export interface IAutoMovieEnvelopeBridge {
  /** Stable bridge identity, unique within the request. */
  id: string;

  /** Assembly the bridge runs along; must be declared by the same request. */
  assembly: string;

  /**
   * Linear thermal transmittance in W/(m*K); finite, at or above zero.
   *
   * @minimum 0
   */
  linearTransmittance: number;

  /**
   * Length in metres; finite and strictly positive.
   *
   * @exclusiveMinimum 0
   */
  length: number;
}
