/**
 * Injectable parameters defining the anatomical orientation of a breast's
 * local feature frame relative to the anterior chest wall outward normal.
 *
 * Mathematical and anatomical basis:
 * - Tilts the chest-wall horizontal outward normal downward by `downwardTiltRad`
 *   toward gravity so the lower pole overhangs the inframammary fold
 *   (`Derived` Rodrigues pitch about lateral axis; tilt angle is an `ESTIMATE`
 *   conventional prior).
 */
export interface IHumanBreastFrameParams {
  /** Downward pitch of the breast axis below the horizontal chest-wall normal, radians (in (-pi/2, pi/2)). */
  readonly downwardTiltRad: number;
}
