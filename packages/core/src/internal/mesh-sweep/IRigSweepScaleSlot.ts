import type { ISweepSectionRow } from "./ISweepSectionRow";

/** A registered scale slot and its prepared row. */
export interface IRigSweepScaleSlot {
  index: number;
  row: ISweepSectionRow | undefined;
}
