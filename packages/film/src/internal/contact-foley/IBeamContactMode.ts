/**
 * A rigid body ringing with free-free beam modes.
 */
export interface IBeamContactMode {
  kind: "beam";

  /**
   * Bar wave speed √(E / ρ) in metres per second.
   */
  waveSpeed: number;

  /**
   * Dimensionless loss factor η.
   */
  lossFactor: number;

  /**
   * Thickness over length, or undefined for the slenderness of the table.
   */
  slenderness?: number | undefined;

  /**
   * Contact duration, the noise burst's decay time constant, in seconds.
   */
  contactSeconds: number;
}
