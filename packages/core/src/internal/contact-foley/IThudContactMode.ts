/**
 * A damped body heard as one fixed low mode.
 */
export interface IThudContactMode {
  kind: "thud";

  /**
   * Mode frequency in Hz, independent of size.
   */
  hz: number;

  /**
   * Amplitude decay time constant of the mode, in seconds.
   */
  decaySeconds: number;

  /**
   * Contact duration, the noise burst's decay time constant, in seconds.
   */
  contactSeconds: number;
}
