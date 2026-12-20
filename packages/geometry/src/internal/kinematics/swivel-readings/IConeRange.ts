/**
 * A swing cone's two cosine ranges over an interval of swivels.
 *
 * The middle cosine `ρ = sqrt(1 - s²)` comes from its sine's range and the
 * outer vector `x` from its sinusoid's, both in closed form.
 */
export interface IConeRange {
  /** The least middle cosine. */
  rhoLow: number;

  /** The greatest middle cosine. */
  rhoHigh: number;

  /** The least outer vector. */
  xLow: number;

  /** The greatest outer vector. */
  xHigh: number;
}
