import type { IHumanTrunkArcPair } from "./IHumanTrunkArcPair";

/** A measured half of the tape envelope, ordered by ascending station. */
export interface IHumanTrunkSide {
  /** Anteroposterior coordinate at maximum lateral reach, mm. */
  readonly contact: readonly number[];

  /** Positive lateral distance from the sagittal plane, mm. */
  readonly reach: readonly number[];

  /** Contour toward the anterior extremum. */
  readonly front: IHumanTrunkArcPair;

  /** Contour toward the posterior extremum. */
  readonly back: IHumanTrunkArcPair;
}
