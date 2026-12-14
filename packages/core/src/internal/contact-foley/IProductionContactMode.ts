/** One damped sinusoid in a modeled contact. */
export interface IProductionContactMode {
  /** Frequency in hertz. */
  hz: number;

  /** Amplitude decay time constant in seconds. */
  decaySeconds: number;

  /** Relative amplitude. */
  gain: number;
}
