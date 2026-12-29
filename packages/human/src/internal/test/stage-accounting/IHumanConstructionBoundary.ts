/** Recorded entry, completion or interruption boundary for a Human construction stage. */
export interface IHumanConstructionBoundary {
  readonly sequence: number;
  readonly stage: string;
  readonly source: "host" | "archive" | "cache";
  readonly status: "entered" | "completed" | "interrupted";
  readonly queryName?: string;
  readonly detail?: string;
}
