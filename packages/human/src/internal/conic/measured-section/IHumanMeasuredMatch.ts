import type { IHumanCurvatureMatchParams } from "../../limbs/curvature-match/IHumanCurvatureMatchParams";

/**
 * A curvature window at the median of one named quadrant.
 *
 * The stations belong to the measured path, in mm. They are fitted
 * observations, independent of the joints that define the path.
 */
export interface IHumanMeasuredMatch extends Omit<
  IHumanCurvatureMatchParams,
  "anchor"
> {
  /** Lateral contact on +v or -v. */
  readonly side: "positive" | "negative";

  /** Axial contact on +u or -u. */
  readonly contact: "front" | "back";
}
