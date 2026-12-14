/**
 * One fixed full angle's half-angle components, used only as coefficients.
 */
export interface IBilinearBoundary {
  /**
   * The full angle, in degrees.
   */
  angle: number;

  /**
   * Cosine of the half angle.
   */
  cosine: number;

  /**
   * Sine of the same original angle-times-half-radians expression.
   */
  sine: number;
}
