/**
 * Type contracts exchanged by AutoMovieHumanEyeGlobe; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanEyeGlobe {
  /**
   * Quantities derived from {@link dimensions}, millimetres along the gaze axis
   * from the globe centre.
   *
   * The scleral ellipsoid has radial semi-axis `a_r` and axial semi-axis `a_x`;
   * the limbus circle of radius `rho_L` lies on it at `x_L = a_x k`, `k =
   * sqrt(1 - rho_L^2 / a_r^2)`. The corneal sphere of radius `r_c` passes
   * through that circle, so its sagittal height above the limbus plane is `s =
   * r_c - sqrt(r_c^2 - rho_L^2)` and the apex is at `x_A = x_L + s`. With the
   * posterior pole at `-a_x`, the axial length is `L = x_A + a_x`, hence `a_x =
   * (L - s) / (1 + k)`.
   */
  export interface IDerived {
    /** Axial semi-axis of the scleral ellipsoid. */
    axial: number;

    /** Limbus plane position. */
    limbus: number;

    /** Corneal sphere centre position. */
    cornealCentre: number;

    /** Corneal apex position. */
    apex: number;
  }

  /** Measures of an eyeball in millimetres. */
  export interface IDimensions {
    /** Scleral radial semi-axis, millimetres. */
    radial: number;
    /** Corneal apex to posterior pole, millimetres. */
    axialLength: number;
    /** Anterior corneal curvature radius, millimetres. */
    cornealRadius: number;
    /** Radius at the corneoscleral boundary, millimetres. */
    limbusRadius: number;
    /** Pupil radius, millimetres. */
    pupilRadius: number;
  }
}
