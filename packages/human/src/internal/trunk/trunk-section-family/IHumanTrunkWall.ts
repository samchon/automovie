import type { IHumanTrunkSide } from "./IHumanTrunkSide";

/**
 * Cross sections perpendicular to the trunk material axis in figure mm.
 *
 * The chart's u axis points forward. Each section contains the chart
 * origin. Its front and back contacts lie on the sagittal plane. Keep
 * lateral observations in chart order through a change of anatomical basis.
 */
export interface IHumanTrunkWall {
  /** Increasing distances along the axis from its first centre, mm. */
  readonly stations: readonly number[];

  /** Signed u coordinates of the anterior contacts, mm. */
  readonly front: readonly number[];

  /** Signed u coordinates of the posterior contacts, mm. */
  readonly back: readonly number[];

  /** The +v side of the envelope. */
  readonly positive: IHumanTrunkSide;

  /** The −v side or an explicit bilateral symmetry constraint. */
  readonly negative: IHumanTrunkSide | "mirror";

  /**
   * Taut tape lengths at these exact planes in mm. Null leaves the
   * corresponding fitted contour unchanged. Omission keeps every fit.
   */
  readonly girths?: readonly (number | null)[];
}
