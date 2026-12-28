/** Prepared log-magnitude and minimum-phase response over the lower half-spectrum. */
export interface IMinimumPhaseSpectrum {
  /** Real log-magnitude bins `0..size/2`. */
  readonly logMag: Float64Array;

  /** Imaginary minimum-phase bins `0..size/2` in radians. */
  readonly minPhase: Float64Array;
}
