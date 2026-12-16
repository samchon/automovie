import type { IHumanMeasuredSide } from "./IHumanMeasuredSide";

/**
 * Cross sections perpendicular to the material axis in figure mm.
 *
 * The chart's u axis points forward. Each section contains the chart
 * origin. Keep the signed u and v contacts in chart order through
 * a change of anatomical basis.
 */
export interface IHumanMeasuredWall {
  /** Increasing distances along the axis from its first centre, mm. */
  readonly stations: readonly number[];

  /** Signed u coordinates of the anterior contacts, mm. */
  readonly front: readonly number[];

  /** Signed u coordinates of the posterior contacts, mm. */
  readonly back: readonly number[];

  /**
   * Signed v offsets of the +u and -u contacts in mm. Omit for a
   * sagittal section. A mirrored section requires both offsets to be zero.
   */
  readonly offsets?: {
    readonly front: readonly number[];
    readonly back: readonly number[];
  };

  /** The +v side of the envelope. */
  readonly positive: IHumanMeasuredSide;

  /** The −v side or an explicit bilateral symmetry constraint. */
  readonly negative: IHumanMeasuredSide | "mirror";

  /**
   * Taut tape lengths at these exact planes in mm. Null leaves the
   * corresponding fitted contour unchanged. Omission keeps every fit.
   */
  readonly girths?: readonly (number | null)[];
}
