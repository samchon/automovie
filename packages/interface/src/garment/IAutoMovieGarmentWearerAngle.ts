/**
 * Signed slope of the displacement between two wearer joint centres.
 *
 * Measure in degrees from the positive run axis towards the positive
 * rise axis in the surface frame. Equal axes or a zero projection leave
 * the angle unavailable with a finding.
 */
export interface IAutoMovieGarmentWearerAngle {
  readonly type: "wearerAngle";
  readonly from: string;
  readonly to: string;
  readonly run: "x" | "y" | "z";
  readonly rise: "x" | "y" | "z";
}
