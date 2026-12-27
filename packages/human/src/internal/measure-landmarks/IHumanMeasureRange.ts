import type { IHumanMeasurePlane } from "./IHumanMeasurePlane";

/** Where a measure is taken that is defined by the greatest or the least section of a part. */
export interface IHumanMeasureRange {
  /** Planes between which it lies. */
  readonly between: readonly [IHumanMeasurePlane, IHumanMeasurePlane];
  /** What is read in each plane between the two. */
  readonly read: "girth" | "breadth" | "back";
  /** Whether the measure is taken where that is greatest or where it is least. */
  readonly at: "greatest" | "least";
}
