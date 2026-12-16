/** Counts of the preparations a lash reader has run. */
export interface IHumanLashProfile {
  /** Margin recoveries, at most one per reader. */
  margins: number;

  /** Row placements, two per side and authored length. */
  rows: number;

  /** Sets returned for a new length or colour. */
  sets: number;
}
