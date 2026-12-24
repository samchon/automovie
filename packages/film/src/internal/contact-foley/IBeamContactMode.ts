/**
 * A rigid body that rings by bending, with the modes of a free-free beam along
 * each of its two longer edges.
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
   * Thickness over length, or undefined for the thickness of the shape.
   */
  slenderness?: number | undefined;

  /**
   * Contact duration, the noise burst's decay time constant, in seconds.
   */
  contactSeconds: number;
}
