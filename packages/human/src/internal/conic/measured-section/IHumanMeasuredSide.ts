import type { IHumanMeasuredArcPair } from "./IHumanMeasuredArcPair";

/** A measured half of the tape envelope, ordered by ascending station. */
export interface IHumanMeasuredSide {
  /** Signed u coordinate at maximum lateral reach, mm. */
  readonly contact: readonly number[];

  /** Positive lateral distance from the chart's u axis, mm. */
  readonly reach: readonly number[];

  /** Contour toward +u. An ellipse means the quarter tangent to both supports. */
  readonly front: IHumanMeasuredArcPair | "ellipse";

  /** Contour toward -u. An ellipse means the quarter tangent to both supports. */
  readonly back: IHumanMeasuredArcPair | "ellipse";
}
