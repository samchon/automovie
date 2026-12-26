/**
 * Shape one auricle in its own drawing plane. The origin stays at the
 * tragion. The root crosses the centre of the concha parallel to the long
 * axis of the anatomical ear. The tip is the rearward point of the outline
 * on the ray perpendicular to this root.
 *
 * These dimensions describe the drawing. They leave the person's measured
 * ear and the selection on the opposite side intact.
 */
export interface IAutoMovieHumanEarPlate {
  /**
   * Straight distance in millimetres from the concha centre projected onto
   * the plane to the tip of the helix.
   *
   * @exclusiveMinimum 0
   */
  readonly length: number;
  /**
   * Distance in millimetres between the two outline points on the root,
   * measured along its axis.
   *
   * @exclusiveMinimum 0
   */
  readonly rootWidth: number;
  /**
   * Share of the root's transverse scale retained at the tip.
   *
   * @exclusiveMinimum 0
   * @maximum 1
   */
  readonly taper: number;
  /**
   * Share of the narrowing that moves towards the tip. Zero gives a smooth
   * taper throughout. One keeps the plate broad until the end.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly tipCurvature: number;
  /**
   * Degrees from the rearward axis towards the outer normal in the plane
   * perpendicular to the root.
   *
   * @exclusiveMinimum -90
   * @exclusiveMaximum 90
   */
  readonly sweep: number;
  /**
   * Degrees below the plane perpendicular to the root. Negative lifts the tip.
   *
   * @exclusiveMinimum -90
   * @exclusiveMaximum 90
   */
  readonly droop: number;
}
